export interface AutomationTemplateVariables {
  username?: string | null;
}

/**
 * Replaces {{username}} tokens in DM or public reply templates.
 * Normalizes optional leading '@' so both "rahul" and "@rahul" render cleanly as "@rahul",
 * falling back to "there" if no username is provided.
 */
export function renderAutomationTemplate(
  template: string,
  variables: AutomationTemplateVariables = {}
): string {
  const cleanUsername = variables.username?.trim().replace(/^@+/, "");
  const handle = cleanUsername ? `@${cleanUsername}` : "there";
  return template.replace(/\{\{\s*username\s*\}\}/gi, handle);
}
