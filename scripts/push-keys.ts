// Print a new VAPID key pair for web push. Paste both lines into .env (and the hosting env vars).
// Generate once: changing the keys invalidates every existing browser subscription.
import * as webpush from "web-push";

const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.log(`VAPID_PUBLIC_KEY="${publicKey}"`);
console.log(`VAPID_PRIVATE_KEY="${privateKey}"`);
