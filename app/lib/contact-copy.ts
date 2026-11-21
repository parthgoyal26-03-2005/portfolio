export const CONTACT_LIMITS = { name: 100, email: 254, message: 5000 } as const;

export const CONTACT_COPY = {
  eyebrow: "Contact",
  heading: "Let's build something useful.",
  description:
    "Have a project in mind or an opportunity to share? I'd love to hear about it.",
  name: "Name",
  email: "Email",
  message: "Message",
  submit: "Send message",
  pending: "Sending...",
  retry: "Try again",
  success: "Message sent. Thanks for reaching out!",
  another: "Send another message",
  errors: {
    contentType: "Please submit the form as JSON.",
    malformed: "The message could not be read. Please try again.",
    tooLarge: "Your message is too long. Please shorten it and try again.",
    invalid:
      "Enter a name, a valid email address, and a message within the field limits.",
    unavailable:
      "Messaging is temporarily unavailable. Please email me directly.",
    failed:
      "Your message could not be sent. Please try again or email me directly.",
    timeout:
      "Delivery could not be confirmed. Please retry or email me directly.",
  },
} as const;
