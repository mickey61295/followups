import { https } from 'firebase-functions/v2'
import { getAuth } from 'firebase-admin/auth'

// Admin guard middleware
export const adminGuard = https.onRequest(async (request, response) => {
  try {
    // Check if user is authenticated
    const auth = getAuth()
    const authHeader = request.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      response.status(401).json({ error: 'Unauthorized - No token provided' })
      return
    }

    const token = authHeader.replace('Bearer ', '')

    // Verify token
    const decodedToken = await auth.verifyIdToken(token)
    if (!decodedToken || !decodedToken.email) {
      response.status(401).json({ error: 'Unauthorized - Invalid token' })
      return
    }

    // Check if user exists in database and has admin role
    // This would typically involve a Firestore lookup
    // For now, we'll use a simple check (in production, this should be more robust)

    // Add admin role check (this is a simplified implementation)
    const decodedClaims = decodedToken

    // Check if user has admin role
    if (!decodedClaims.role || decodedClaims.role !== 'ADMIN') {
      response.status(403).json({ error: 'Forbidden - Admin access required' })
      return
    }

    // If we get here, user is authenticated admin
    // Add user info to request context for downstream functions
    (request as any).user = {
      uid: decodedClaims.uid,
      email: decodedClaims.email,
      role: decodedClaims.role
    }

  } catch (error) {
    console.error('Admin guard error:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})