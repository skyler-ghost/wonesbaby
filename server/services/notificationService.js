import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      // Fail fast so the Resend fallback kicks in when the host blocks SMTP
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    })
  : null

const sendViaResend = async (to, subject, text) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.resendForm.from, to: [to], subject, text }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
}

// Never throws: a failed email must not break an order.
// Order: SMTP -> (if it fails) Resend -> (if it fails) log the error.
const send = async (to, subject, text) => {
  if (!transporter && !env.resendApiKey) {
    console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`)
    return
  }

  if (transporter) {
    try {
      await transporter.sendMail({ from: env.smtp.from, to, subject, text })
      return
    } catch (err) {
      console.error(`SMTP email to ${to} failed: ${err.message}`)
    }
  }

  if (env.resendApiKey) {
    try {
      await sendViaResend(to, subject, text)
      return
    } catch (err) {
      console.error(`Resend email to ${to} failed: ${err.message}`)
    }
  }

  console.error(`Email to ${to} could not be sent: ${subject}`)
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
