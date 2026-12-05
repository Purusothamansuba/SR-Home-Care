let scriptPromise = null

/**
 * Dynamically loads the Razorpay Standard Checkout script once.
 */
export function loadRazorpayCheckout() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(window.Razorpay)
  }
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => {
      if (window.Razorpay) {
        resolve(window.Razorpay)
      } else {
        scriptPromise = null
        reject(new Error('Razorpay Checkout SDK failed to initialize.'))
      }
    }
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Failed to load Razorpay Checkout script.'))
    }
    document.body.appendChild(script)
  })

  return scriptPromise
}
