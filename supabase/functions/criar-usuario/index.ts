// ============================================================
// Edge Function: criar-usuario
// Arquivo: supabase/functions/criar-usuario/index.ts
// ============================================================
// Esta função roda no servidor do Supabase com permissões de admin.
// O frontend chama esta função em vez de chamar a Admin API diretamente.
// ============================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Responde ao preflight CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Verifica se quem está chamando é um coordenador autenticado
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Cliente com a chave do usuário logado (para verificar o papel)
    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Verifica se o usuário logado é coordenador
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Sessão inválida." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: perfil } = await supabaseUser
      .from("usuarios")
      .select("papel_coordenador")
      .eq("id", user.id)
      .single();

    if (!perfil?.papel_coordenador) {
      return new Response(JSON.stringify({ error: "Acesso negado. Apenas coordenadores podem criar usuários." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Lê os dados do novo usuário
    const { email, senha, nome, papel_coordenador, papel_criador, papel_avaliador, ativo } = await req.json();

    if (!email || !senha || !nome) {
      return new Response(JSON.stringify({ error: "Nome, e-mail e senha são obrigatórios." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Cliente admin com a service_role key (segura — roda só no servidor)
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // 4. Cria o usuário no Auth
    const { data: novoUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true, // confirma o e-mail automaticamente
    });

    if (authError) {
      return new Response(JSON.stringify({ error: authError.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Cria o perfil na tabela usuarios
    const { error: dbError } = await supabaseAdmin.from("usuarios").insert({
      id: novoUser.user.id,
      nome,
      email,
      papel_coordenador: papel_coordenador ?? false,
      papel_criador: papel_criador ?? false,
      papel_avaliador: papel_avaliador ?? false,
      ativo: ativo ?? true,
    });

    if (dbError) {
      // Desfaz a criação no Auth se falhar no banco
      await supabaseAdmin.auth.admin.deleteUser(novoUser.user.id);
      return new Response(JSON.stringify({ error: dbError.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, uid: novoUser.user.id }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: "Erro interno: " + err.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
