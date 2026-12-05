package edu.ieu.gpaplanner.mail;

/** Gönderilecek e-posta: HTML gövde ve HTML göstermeyen istemciler için düz metin. */
public record EmailMessage(String to, String subject, String html, String text) {
}
