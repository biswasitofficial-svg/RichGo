import { state } from "../../core/state.mjs";
import { esc } from "../../core/format.mjs";

function authNoticeMarkup() {
  if (!state.authNotice) return "";
  return '<div class="auth-alert auth-alert-' + esc(state.authNoticeKind || "info") + '" role="status">' +
    esc(state.authNotice) + '</div>';
}
export function passwordEyeMarkup(visible){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(visible?'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/>':'<path d="m3 3 18 18M10.6 6.1c.5-.1.9-.1 1.4-.1 6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.8M6.5 6.5C3.5 8.4 2 12 2 12s3.5 6 10 6c1.2 0 2.4-.2 3.4-.6M10.1 10.1a2.7 2.7 0 0 0 3.8 3.8"/>')+'</svg>';}
function authPasswordField(name, label, id, autocomplete, placeholder) {
  return '<label class="auth-field">' + label +
    '<span class="auth-input-wrap"><input id="' + id + '" name="' + name + '" type="password" autocomplete="' + autocomplete +
    '" placeholder="' + placeholder + '" '+(autocomplete==="new-password"?'minlength="6"':"")+' required>' +
    '<button class="password-toggle" type="button" data-action="toggle-password" data-target="' + id + '" aria-label="Show password" aria-pressed="false">'+passwordEyeMarkup(false)+'</button></span></label>';
}
export function authMarkup() {
  const mode = state.authMode;
  const signup = mode === "signup";
  const forgot = mode === "forgot";
  const reset = mode === "reset";
  const verify = mode === "verify" || mode === "reset-sent";
  const emailValue = esc(state.authEmail || "");
  let content = "";

  if (mode==="confirm-email") {
    content='<div class="auth-state-view"><div class="auth-state-icon">✉</div><span class="eyebrow">RICHGO ACCOUNT</span><h2>Verify your email</h2><p>Confirm your email to securely activate and sign in to your RichGo account.</p>'+authNoticeMarkup()+'<div class="auth-state-actions"><button class="btn btn-primary btn-full" type="button" data-action="verify-email-link">Verify & sign in</button><button class="btn btn-quiet btn-full" type="button" data-action="back-to-signin">Back to sign in</button></div></div>';
  } else if (verify) {
    const isReset = mode === "reset-sent";
    content = '<div class="auth-state-view"><div class="auth-state-icon">' + (isReset ? '↗' : '✉') + '</div>' +
      '<span class="eyebrow">' + (isReset ? "PASSWORD RECOVERY" : "EMAIL VERIFICATION") + '</span>' +
      '<h2>' + (isReset ? "Check your inbox" : "Verify your email") + '</h2>' +
      '<p>' + (isReset
        ? "If an account exists for this address, a secure password reset link is on its way to:"
        : "We sent a confirmation link to:") + '</p>' +
      '<strong class="auth-email-display">' + emailValue + '</strong>' +
      '<p class="auth-state-help">' + (isReset
        ? "Open the link on this device, then choose a new password. Check your spam folder if it does not arrive."
        : "Confirm your email address to activate your RichGo account. Check your spam folder if you cannot find it.") + '</p>' +
      authNoticeMarkup() +
      '<div class="auth-state-actions">' +
        (isReset
          ? '<button class="btn btn-primary btn-full" type="button" data-action="resend-reset">Send another reset link</button>'
          : '<button class="btn btn-primary btn-full" type="button" data-action="resend-confirmation">Resend confirmation email</button>') +
        '<button class="btn btn-quiet btn-full" type="button" data-action="back-to-signin">Back to sign in</button>' +
      '</div></div>';
  } else if (reset) {
    content = '<div class="auth-card-heading"><span class="eyebrow">SECURE YOUR ACCOUNT</span>' +
      '<h2>Set a new password</h2><p>Choose a strong password you have not used before.</p></div>' +
      authNoticeMarkup() +
      '<form id="reset-form" class="form-stack">' +
        authPasswordField("new_password", "New password", "reset-new-password", "new-password", "6+ characters, letters & numbers") +
        authPasswordField("confirm_password", "Confirm new password", "reset-confirm-password", "new-password", "Re-enter your password") +
        '<button class="btn btn-primary btn-full auth-submit" type="submit">Update password</button>' +
      '</form>' +
      '<div class="auth-switch"><button class="text-button" type="button" data-action="back-to-signin">Back to sign in</button></div>';
  } else {
    const title = signup ? "Create your account" : (forgot ? "Reset your password" : "Welcome back");
    const description = signup
      ? "Join RichGo and turn your creativity into rewards."
      : (forgot ? "We will email you a secure link to reset your password." : "Sign in to continue to your RichGo workspace.");
    content = '<div class="auth-card-heading"><span class="eyebrow">' +
      (signup ? "JOIN RICHGO" : (forgot ? "ACCOUNT RECOVERY" : "RICHGO ACCOUNT")) +
      '</span><h2>' + title + '</h2><p>' + description + '</p></div>' +
      authNoticeMarkup();



    content += '<form id="auth-form" class="form-stack">';
    if (signup) {
      content += '<label class="auth-field">Full name<input name="full_name" type="text" autocomplete="name" placeholder="Your full name" required maxlength="80"></label>';
    }
    content += '<label class="auth-field">Email address<input name="email" type="email" autocomplete="email" placeholder="you@example.com" value="' + emailValue + '" required></label>';

    if (signup) {
      content += authPasswordField("password", "Password", "signup-password", "new-password", "6+ characters, letters & numbers");
      content += authPasswordField("confirm_password", "Confirm password", "signup-confirm-password", "new-password", "Re-enter your password");
    } else if (!forgot) {
      content += authPasswordField("password", "Password", "signin-password", "current-password", "Enter your password");
    }

    content += '<button class="btn btn-primary btn-full auth-submit" type="submit">' +
      (signup ? "Create account" : (forgot ? "Send reset link" : "Sign in")) + '</button></form>';

    if (!signup && !forgot) {
      content += '<button class="text-button forgot-button" type="button" data-action="forgot-password">Forgot password?</button><div class="auth-separate-switch">New to RichGo? <button class="text-button" type="button" data-action="set-auth-mode" data-mode="signup">Create account</button></div>';
    } else if (signup) {
      content += '<div class="auth-separate-switch">Already have an account? <button class="text-button" type="button" data-action="set-auth-mode" data-mode="signin">Sign in</button></div>';
    }
    if (forgot) {
      content += '<div class="auth-switch"><button class="text-button" type="button" data-action="back-to-signin">Back to sign in</button></div>';
    }
  }

  return '<div class="auth-shell auth-shell-mobile'+(mode==="signin"?' rg-auth-signin':'')+'">' +
    '<section class="auth-story">' +
      '<a class="brand brand-large" href="/"><img class="brand-mark" src="/assets/mark.svg" alt=""><span>' + (state.page==="leaderboard"?"Rewards":"R!CHGO") + '</span></a>' +
      '<div class="story-copy"><span class="eyebrow">THE CREATOR REWARD PLATFORM</span>' +
        '<h1>Make your creativity <em>count.</em></h1>' +
        '<p>Watch a reference. Recreate it your way. Submit your work and earn when it gets approved.</p>' +
        '<div class="story-points"><div><span class="point-check">✓</span><span>Clear video tasks and instructions</span></div>' +
        '<div><span class="point-check">✓</span><span>Rewards set transparently by admins</span></div>' +
        '<div><span class="point-check">✓</span><span>Track reviews, earnings and withdrawals</span></div></div>' +
      '</div>' +
      '<div class="story-foot">Create with purpose. Grow with RichGo.</div>' +
    '</section>' +
    '<section class="auth-panel"><div class="auth-card">' +
      '<a class="brand auth-card-brand" href="/"><img class="brand-mark" src="/assets/mark.svg" alt=""><span>R!CHGO</span></a>' +
      content +
      '<div class="auth-note">A secure RichGo account experience.</div><nav class="rg-auth-public-links" aria-label="Help and policies"><a href="/help/">Help</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></nav>' +
    '</div><div class="auth-copyright">© ' + new Date().getFullYear() + ' RichGo</div></section>' +
    '<div class="toast-region"></div></div>';
}

