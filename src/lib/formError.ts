// What is wrong in a form: the name of a field and the text beside it. "form" = the form as a whole.
// Nothing was saved. The admin sees the form again with what they typed.
export class FormError extends Error {
  constructor(readonly fields: Record<string, string>) {
    super("The form has errors");
    this.name = "FormError";
  }
}
