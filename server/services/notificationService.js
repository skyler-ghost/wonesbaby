import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      // Fail fast when the host blocks SMTP
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    })
  : null

// Parses "Name <email@x.com>" or a bare address into SendGrid's { email, name } shape
const parseFrom = (from) => {
  const m = String(from).match(/^\s*(.*?)\s*<([^>]+)>\s*$/)
  return m && m[1] ? { email: m[2], name: m[1].replace(/^"|"$/g, '') } : { email: m ? m[2] : String(from).trim() }
}

const sendViaSendGrid = async (to, subject, text) => {
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.sendgridApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: parseFrom(env.smtp.from),
      subject,
      content: [{ type: 'text/plain', value: text }],
    }),
  })
  // SendGrid answers 202 Accepted with an empty body on success
  if (!res.ok) throw new Error(`SendGrid ${res.status} (from: ${env.smtp.from}): ${await res.text()}`)
}

// Never throws: a failed email must not break an order. Resolves true if sent, false if not.
// Order: SendGrid -> (if it fails or isn't set) SMTP -> (if it fails) log the error.
const send = async (to, subject, text) => {
  if (!transporter && !env.sendgridApiKey) {
    console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`)
    return false
  }

  if (env.sendgridApiKey) {
    try {
      await sendViaSendGrid(to, subject, text)
      return true
    } catch (err) {
      console.error(`SendGrid email to ${to} failed: ${err.message}`)
    }
  }

  if (transporter) {
    try {
      await transporter.sendMail({ from: env.smtp.from, to, subject, text })
      return true
    } catch (err) {
      console.error(`SMTP email to ${to} failed: ${err.message}`)
    }
  }

  console.error(`Email to ${to} could not be sent: ${subject}`)
  return false
}

const trackUrl = (order) => `${env.clientUrl}/track?order=${encodeURIComponent(order.orderNumber)}`

export const sendOrderConfirmation = (order) =>
  send(
    order.email,
    `Order ${order.orderNumber} received`,
    [
      `Hi ${order.shipping.fullName},`,
      '',
      `Thank you for your order! Your order number is ${order.orderNumber}.`,
      `Total: ${order.total.toFixed(2)} ${order.currency}`,
      '',
      `Track it any time with your order number and this email address: ${trackUrl(order)}`,
      '',
      'Wones Baby',
    ].join('\n')
  )

export const sendPaymentReceived = (order) =>
  send(
    order.email,
    `Payment received for order ${order.orderNumber}`,
    `Hi ${order.shipping.fullName},\n\nWe've received your payment for order ${order.orderNumber}. We'll start preparing it now.\n\nTrack it: ${trackUrl(order)}\n\nWones Baby`
  )

export const sendStatusUpdate = (order, note) =>
  send(
    order.email,
    `Order ${order.orderNumber} is now ${order.status}`,
    [
      `Hi ${order.shipping.fullName},`,
      '',
      `Your order ${order.orderNumber} is now: ${order.status}.`,
      note ? `Note: ${note}` : '',
      order.trackingNumber ? `Tracking number: ${order.trackingNumber}` : '',
      '',
      `Track it: ${trackUrl(order)}`,
      '',
      'Wones Baby',
    ]
      .filter((line, i, arr) => line !== '' || arr[i - 1] !== '')
      .join('\n')
  )

// Admin reply to a contact-form message. Resolves true if the email was sent.
export const sendContactReply = (to, subject, text) => send(to, subject, text)
