import { env } from '../config/env.js'

// Sends through EmailJS's REST API (plain HTTPS, so it works on Render).
// Needs a template that uses {{to_email}}, {{subject}} and {{message}}, with "To Email" set to {{to_email}}.
// In EmailJS: Account > Security > enable "Allow EmailJS API for non-browser applications".
const emailjsReady = () =>
  env.emailjs.serviceId && env.emailjs.templateId && env.emailjs.publicKey && env.emailjs.privateKey

const sendViaEmailJS = async (to, subject, text) => {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: env.emailjs.serviceId,
      template_id: env.emailjs.templateId,
      user_id: env.emailjs.publicKey,
      accessToken: env.emailjs.privateKey,
      template_params: { to_email: to, subject, message: text, from_name: 'Wones Baby' },
    }),
  })
  // EmailJS answers 200 "OK" on success
  if (!res.ok) throw new Error(`EmailJS ${res.status}: ${await res.text()}`)
}

// Never throws: a failed email must not break an order. Resolves true if sent, false if not.
const send = async (to, subject, text) => {
  if (!emailjsReady()) {
    console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`)
    return false
  }
  try {
    await sendViaEmailJS(to, subject, text)
    return true
  } catch (err) {
    console.error(`EmailJS email to ${to} failed: ${err.message}`)
    return false
  }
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
