import { https } from 'firebase-functions/v2'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Initialize Firebase Admin
const app = initializeApp()
const auth = getAuth(app)
const db = getFirestore(app)

// Export Firebase functions
export const helloWorld = https.onRequest((request, response) => {
  response.json({ message: 'Hello from Firebase Functions!' })
})

export { auth, db }