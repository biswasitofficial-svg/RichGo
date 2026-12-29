import { state } from "../../core/state.mjs";
import { supabase } from "../../services/supabase-client.mjs";

export function authRedirectUrl(flow) {
  const url = new URL(window.location.origin + "/");
  if (flow) url.searchParams.set("auth", flow);
  return url.toString();
}
export function validRichGoPassword(password){return Array.from(String(password||"")).length>=6&&/\p{L}/u.test(password)&&/\p{N}/u.test(password);}

export function createAuthController({setBusy,render,acceptSession,toast}){
async function submitAuth(form) {
  const data = new FormData(form);
  const mode = state.authMode;
  const email = String(data.get("email") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  if (!email) throw new Error("Enter your email address.");

  if (mode === "signup" && password !== String(data.get("confirm_password") || "")) {
    throw new Error("Your passwords do not match.");
  }
  if (mode === "signup" && !validRichGoPassword(password)) throw new Error("Use at least 6 characters, including a letter and a number.");

  setBusy(form, true, mode === "signup" ? "Creating account…" : (mode === "forgot" ? "Sending reset link…" : "Signing in…"));
  state.authEmail = email;
  state.authNotice = "";
  try {
    if (mode === "signup") {
      const fullName = String(data.get("full_name") || "").trim();
      if (!fullName) throw new Error("Enter your full name.");
      const result = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: authRedirectUrl("confirmed")
        }
      });
      if (result.error) throw result.error;

      if (result.data.user && Array.isArray(result.data.user.identities) && result.data.user.identities.length === 0) {
        state.authMode = "signin";
        state.authNotice = "This email may already be registered. Try signing in or reset your password.";
        state.authNoticeKind = "info";
        render();
      } else if (result.data.session) {
        if(result.data.user?.id)try{localStorage.setItem("richgo-signup-start:"+result.data.user.id,"1");}catch(e){}
        await acceptSession(result.data.session);
        toast("Welcome to RichGo!", "success");
      } else {
        if(result.data.user?.id)try{localStorage.setItem("richgo-signup-start:"+result.data.user.id,"1");}catch(e){}
        state.authMode = "verify";
        state.authNotice = "";
        state.authNoticeKind = "success";
        render();
      }
    } else if (mode === "forgot") {
      const result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authRedirectUrl("reset")
      });
      if (result.error) throw result.error;
      state.authMode = "reset-sent";
      state.authNotice = "";
      state.authNoticeKind = "success";
      render();
    } else {
      const result = await supabase.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      await acceptSession(result.data.session);
      toast("Signed in successfully.", "success");
    }
  } catch (error) {
    if (mode === "signin" && /email not confirmed|email_not_confirmed/i.test(error.message || "")) {
      state.authMode = "verify";
      state.authNotice = "Please confirm your email address before signing in. You can resend the confirmation link below.";
      state.authNoticeKind = "info";
    } else {
      state.authNotice = error.message || "Authentication could not be completed. Please try again.";
      state.authNoticeKind = "error";
    }
    render();
  } finally {
    setBusy(form, false);
  }
}
async function submitResetPassword(form) {
  const data = new FormData(form);
  const password = String(data.get("new_password") || "");
  const confirmation = String(data.get("confirm_password") || "");
  if (!validRichGoPassword(password)) throw new Error("Use at least 6 characters, including a letter and a number.");
  if (password !== confirmation) throw new Error("Your passwords do not match.");

  setBusy(form, true, "Updating password…");
  try {
    const result = await supabase.auth.updateUser({ password: password });
    if (result.error) throw result.error;
    state.authMode = "signin";
    state.authEmail = state.user && state.user.email ? state.user.email : state.authEmail;
    state.authNotice = "Your password has been updated. Sign in with your new password.";
    state.authNoticeKind = "success";
    await supabase.auth.signOut();
    state.session = null;
    state.user = null;
    state.profile = null;
    render();
  } catch (error) {
    state.authNotice = error.message || "Password could not be updated. Request a new reset link.";
    state.authNoticeKind = "error";
    render();
  } finally {
    setBusy(form, false);
  }
}
async function resendAuthEmail(type) {
  if (!state.authEmail) {
    state.authMode = "signin";
    state.authNotice = "Enter your email address to continue.";
    state.authNoticeKind = "info";
    render();
    return;
  }
  try {
    let result;
    if (type === "signup") {
      result = await supabase.auth.resend({
        type: "signup",
        email: state.authEmail,
        options: { emailRedirectTo: authRedirectUrl("confirmed") }
      });
    } else {
      result = await supabase.auth.resetPasswordForEmail(state.authEmail, {
        redirectTo: authRedirectUrl("reset")
      });
    }
    if (result.error) throw result.error;
    state.authNotice = type === "signup"
      ? "A new confirmation email has been requested. Check your inbox."
      : "If an account exists for this address, a new reset email is on its way.";
    state.authNoticeKind = "success";
  } catch (error) {
    state.authNotice = error.message || "The email could not be sent. Please try again later.";
    state.authNoticeKind = "error";
  }
  render();
}

return {submitAuth,submitResetPassword,resendAuthEmail};
}
