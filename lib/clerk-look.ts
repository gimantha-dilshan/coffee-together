// How every Clerk screen looks: sign in, sign up, code entry, forgot password, the user menu.
// Plain values, not CSS variables: Clerk mixes them into other shades and old browsers need real colours.
const ink = "#21170f", soft = "#66543f", paper = "#fbf6ea", paper2 = "#efe5d0", edge = "#8d7a60", lamp = "#ffc93c", onLamp = "#17231e";

// Clerk sets borders and shadows again per variant, so those two need !important.
const ring = { outline: `2px solid ${ink}`, outlineOffset: "2px", boxShadow: "none !important" };
const textLink = { color: ink, fontSize: "1rem", fontWeight: 590, textDecoration: "underline", textUnderlineOffset: "0.2em", "&:hover": { color: soft }, "&:focus-visible": ring };
const field = {
  minHeight: "2.75rem", border: `1px solid ${edge}`, borderWidth: "1px !important", borderRadius: 0, boxShadow: "none !important", background: "#fff", color: ink, fontSize: "1rem",
  "&:hover": { borderColor: ink, boxShadow: "none !important" },
  "&:focus": { borderColor: ink, outline: `2px solid ${ink}`, outlineOffset: "0px", boxShadow: "none !important" },
  "&[aria-invalid=true], &[data-feedback=error]": { borderColor: "#a3301a", outline: "1px solid #a3301a", outlineOffset: "0px" },
};
const second = {
  minHeight: "2.75rem", border: `1px solid ${edge}`, borderWidth: "1px !important", borderRadius: 0, boxShadow: "none !important", background: "#fff", color: ink, fontSize: "1rem",
  "&:hover": { background: paper2, borderColor: ink }, "&:focus-visible": ring,
};

export const clerkLook = {
  options: { elevation: "flush" as const, socialButtonsVariant: "blockButton" as const },
  variables: {
    // Ink, not yellow: Clerk also uses the primary colour for links and rings on paper.
    colorPrimary: ink,
    colorPrimaryForeground: paper,
    colorBackground: paper,
    colorForeground: ink,
    colorMuted: paper2,
    colorMutedForeground: soft,
    colorNeutral: ink,
    colorBorder: ink,
    colorInput: "#ffffff",
    colorInputForeground: ink,
    colorRing: ink,
    colorDanger: "#a3301a",
    colorSuccess: "#2c6636",
    colorWarning: "#8a4d00",
    colorModalBackdrop: "rgba(12, 36, 30, 0.85)",
    borderRadius: "0px",
    fontFamily: '"Public Sans", system-ui, sans-serif',
    fontFamilyButtons: '"Public Sans", system-ui, sans-serif',
    fontSize: "0.9375rem",
    fontWeight: { normal: 400, medium: 590, semibold: 590, bold: 630 },
  },
  elements: {
    logoBox: { display: "none" },
    card: { gap: "1.35rem" },
    main: { gap: "1.1rem" },
    form: { gap: "1.4rem" },
    footer: { marginTop: "1.1rem", "& > :not(:first-child)": { marginTop: "0" } },
    header: { textAlign: "left" as const },
    headerTitle: { fontSize: "1.6rem", fontWeight: 630, lineHeight: 1.15, textAlign: "left" as const },
    headerSubtitle: { fontSize: "1rem", color: soft, textAlign: "left" as const },
    socialButtonsBlockButton: second,
    alternativeMethodsBlockButton: second,
    socialButtonsBlockButtonText: { fontSize: "1rem", fontWeight: 590, color: ink },
    dividerLine: { background: "#d9cab0" },
    dividerText: { color: soft, fontSize: "0.9375rem" },
    formFieldLabel: { fontSize: "1rem", fontWeight: 590, color: ink },
    formFieldInput: field,
    formFieldInputShowPasswordButton: { color: soft, minWidth: "2.5rem", minHeight: "2.5rem", "&:focus-visible": ring },
    formFieldErrorText: { fontSize: "0.9375rem", color: "#a3301a" },
    formFieldAction: textLink,
    otpCodeFieldInput: { ...field, minHeight: "3rem", fontSize: "1.35rem", fontWeight: 590 },
    formButtonPrimary: {
      minHeight: "2.75rem", border: 0, borderRadius: 0, boxShadow: "none !important", background: lamp, color: onLamp, fontSize: "1rem", fontWeight: 590,
      "&::before, &::after": { display: "none" },
      "&:hover": { background: "#ffd970", color: onLamp },
      "&:active": { background: "#eab52a" },
      "&:focus-visible": ring,
    },
    buttonArrowIcon: { display: "none" },
    formResendCodeLink: textLink,
    backLink: textLink,
    footerActionText: { fontSize: "1rem", color: soft },
    footerActionLink: textLink,
    identityPreview: { justifyContent: "flex-start", marginInline: 0, paddingInline: 0 },
    identityPreviewText: { fontSize: "1rem", color: ink },
    identityPreviewEditButton: { color: ink, minWidth: "2.75rem", minHeight: "2.75rem", "&:focus-visible": ring },
    alert: { border: "1px solid #a3301a", borderRadius: 0, boxShadow: "none !important" },
    alertText: { fontSize: "0.9375rem" },

    // A person is a cup seen from above, so the round picture gets a rim and a handle.
    userButtonTrigger: {
      position: "relative" as const, width: "2.75rem", height: "2.75rem", borderRadius: "50%",
      "&:focus, &:focus-visible": { boxShadow: "none !important" },
      "&:focus-visible": { outline: "2px solid #edf5ee", outlineOffset: "5px" },
      "&::before": { content: '""', position: "absolute" as const, top: "32%", right: "-0.35rem", width: "0.85rem", height: "36%", border: `0.2rem solid ${lamp}`, borderRadius: "40%" },
    },
    userButtonAvatarBox: { position: "relative" as const, width: "2.5rem", height: "2.5rem", border: `0.2rem solid ${lamp}`, borderRadius: "50%", background: "#4a2617" },
    userButtonPopoverCard: { border: `1px solid ${edge}`, borderRadius: 0, boxShadow: "none !important" },
    userButtonPopoverActionButton: { minHeight: "2.75rem", fontSize: "1rem", color: ink, "&:focus-visible": ring },
  },
};

/** Our words for the first step. Pass as `localization` to ClerkProvider: Clerk reads it only there. */
export const clerkWords = {
  signIn: { start: { title: "Sign in", subtitle: "Use Google or the email you signed up with.", actionText: "No account yet?", actionLink: "Make one" } },
  signUp: { start: { title: "Make an account", subtitle: "Use Google or your email address.", actionText: "Have an account already?", actionLink: "Sign in" } },
};
