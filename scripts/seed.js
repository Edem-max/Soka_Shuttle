import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { initializeApp } from 'firebase/app'
import { getFirestore, setDoc, addDoc, collection, doc } from 'firebase/firestore'

// Load .env.local manually
const __dir = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(__dir, '../.env.local')
const envVars = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.startsWith('//'))
    .map((l) => l.split('=').map((s) => s.trim()))
)

const app = initializeApp({
  apiKey: envVars.VITE_FIREBASE_API_KEY,
  authDomain: envVars.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: envVars.VITE_FIREBASE_PROJECT_ID,
  storageBucket: envVars.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: envVars.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: envVars.VITE_FIREBASE_APP_ID,
})

const db = getFirestore(app)

async function seed() {
  console.log('Seeding Firestore...\n')

  // --- Shuttles ---
  await setDoc(doc(db, 'shuttles', 'shuttle-1'), {
    id: 'shuttle-1',
    name: 'Shuttle One',
    driverId: 'sample-driver-1',
    driverName: 'Marcus Johnson',
    status: 'active',
    tripsToday: 4,
  })
  await setDoc(doc(db, 'shuttles', 'shuttle-2'), {
    id: 'shuttle-2',
    name: 'Shuttle Two',
    driverId: 'sample-driver-2',
    driverName: 'Priya Nair',
    status: 'delayed',
    tripsToday: 2,
  })
  console.log('✓ Shuttles added')

  // --- Sample Requests ---
  const today = new Date()
  const future1 = new Date(today); future1.setDate(today.getDate() + 3)
  const future2 = new Date(today); future2.setDate(today.getDate() + 5)
  const past1 = new Date(today); past1.setDate(today.getDate() - 2)

  await addDoc(collection(db, 'requests'), {
    studentId: 'sample-student-1',
    studentName: 'Aiko Tanaka',
    pickupLocation: 'Soka University Main Gate',
    destination: 'Aliso Viejo Town Center',
    date: future1.toISOString().split('T')[0],
    time: '14:00',
    passengers: 2,
    notes: 'Need to pick up a package',
    status: 'pending',
    assignedShuttleId: null,
    submittedAt: new Date(),
    reviewedAt: null,
    reviewedBy: null,
  })

  await addDoc(collection(db, 'requests'), {
    studentId: 'sample-student-2',
    studentName: 'Leo Ferreira',
    pickupLocation: 'Student Housing Block A',
    destination: 'CVS Pharmacy — Aliso Viejo',
    date: future2.toISOString().split('T')[0],
    time: '10:30',
    passengers: 1,
    notes: '',
    status: 'approved',
    assignedShuttleId: 'shuttle-1',
    submittedAt: new Date(),
    reviewedAt: new Date(),
    reviewedBy: 'sample-admin-1',
  })

  await addDoc(collection(db, 'requests'), {
    studentId: 'sample-student-3',
    studentName: 'Zara Okonkwo',
    pickupLocation: 'Soka University Library',
    destination: 'Laguna Niguel Regional Park',
    date: past1.toISOString().split('T')[0],
    time: '09:00',
    passengers: 4,
    notes: 'Group field trip',
    status: 'denied',
    assignedShuttleId: null,
    submittedAt: new Date(),
    reviewedAt: new Date(),
    reviewedBy: 'sample-admin-1',
  })
  console.log('✓ Sample requests added')

  // --- Sample Alerts ---
  await addDoc(collection(db, 'alerts'), {
    driverId: 'sample-driver-2',
    driverName: 'Priya Nair',
    shuttleId: 'shuttle-2',
    type: 'delayed',
    message: 'Shuttle 2 is running approximately 15 minutes late due to traffic on Aliso Creek Rd.',
    estimatedDuration: '15 minutes',
    sentAt: new Date(),
    active: true,
  })

  await addDoc(collection(db, 'alerts'), {
    driverId: 'sample-driver-1',
    driverName: 'Marcus Johnson',
    shuttleId: 'shuttle-1',
    type: 'back',
    message: 'Shuttle 1 is back on schedule. All services running normally.',
    estimatedDuration: null,
    sentAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    active: false,
  })
  console.log('✓ Sample alerts added')

  console.log('\nSeed complete! You can now log in and test all views.')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
