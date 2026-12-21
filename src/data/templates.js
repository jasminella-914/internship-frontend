// Fillable templates for requirements 1, 3, 6 and 7 (revised design).
// {{STUDENT_NAME}}, {{PROGRAM}}, {{HOURS}} and {{DATE}} are filled in when the template opens.
// PLACEHOLDER wording — replace with the official forms of the SIP Manual.
export const TEMPLATES = {
  1: `MINDANAO STATE UNIVERSITY AT NAAWAN
STUDENT INTERNSHIP PROGRAM (SIP)
APPLICATION AND AGREEMENT FORM

Name: {{STUDENT_NAME}}
Program: {{PROGRAM}}
Date: {{DATE}}

I apply to take part in the Student Internship Program of MSU at Naawan. I agree to follow the SIP Manual, the rules of the university, and the rules of my Host Training Establishment, and to complete the required {{HOURS}} hours.

Student Signature: ___________________`,
  3: `APPLICATION FOR INTERNSHIP

Date: {{DATE}}

To the Human Resources Manager:

I am {{STUDENT_NAME}}, a graduating {{PROGRAM}} student at Mindanao State University at Naawan. I would like to apply for an internship position to complete my required {{HOURS}} hours of On-the-Job Training.

Respectfully,
{{STUDENT_NAME}}`,
  6: `MINDANAO STATE UNIVERSITY AT NAAWAN
PARENT / GUARDIAN CONSENT FORM

Date: {{DATE}}

I/We hereby grant permission for our son/daughter, {{STUDENT_NAME}} ({{PROGRAM}}), to undergo the required {{HOURS}}-hour On-the-Job Training.

Parent/Guardian Name and Signature: ___________________`,
  7: `MINDANAO STATE UNIVERSITY AT NAAWAN
NOTARIZED INTERNSHIP ELIGIBILITY FORM

Student Name: {{STUDENT_NAME}}
Program: {{PROGRAM}}
Date: {{DATE}}

This certifies that the above-named student is eligible to take part in the Student Internship Program.

Student Signature: ___________________`,
};

export function fillTemplate(text, values) {
  return Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, value), text);
}
