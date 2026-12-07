// Firebase setup: login + database. The config below is public by design;
// the data is protected by the Firestore security rules in firestore.rules.
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithRedirect,signOut,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,query,orderBy,limit,onSnapshot,setDoc,updateDoc,deleteDoc,getDoc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAbC0NmM7BbYVaHp3DOlfjht4uYKrejijM",
  authDomain: "melisa-s-expenditure-tracker.firebaseapp.com",
  projectId: "melisa-s-expenditure-tracker",
  storageBucket: "melisa-s-expenditure-tracker.firebasestorage.app",
  messagingSenderId: "684479525564",
  appId: "1:684479525564:web:07e316c3da59b2dc16d6b9"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let fs;
try { fs = initializeFirestore(app, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})}); }
catch (e) { fs = initializeFirestore(app, {}); } // e.g. private browsing: no offline cache

export const watchAuth = cb => onAuthStateChanged(auth, cb);
export async function google() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({prompt: "select_account"});
  try { await signInWithPopup(auth, p); }
  catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return signInWithRedirect(auth, p);
    throw e;
  }
}
export const emailIn = (e, p) => signInWithEmailAndPassword(auth, e, p);
export async function emailUp(e, p) { const c = await createUserWithEmailAndPassword(auth, e, p); await sendEmailVerification(c.user); }
export const resetPw = e => sendPasswordResetEmail(auth, e);
export const resendVerify = () => sendEmailVerification(auth.currentUser);
export async function refreshUser() { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); return auth.currentUser; }
export const logOut = () => signOut(auth);
export async function getRole(email) { const s = await getDoc(doc(fs, "roles", email.toLowerCase())); return s.exists() ? s.data().role : null; }

// Small wrapper with the same shape the app uses everywhere (collection/doc/set/onSnapshot).
// Writes return at once: Firestore saves them on the phone first and syncs when online.
export function makeDB(onErr) {
  const bg = p => { p.catch(onErr); return Promise.resolve(); };
  const D = r => ({id: r.id, set: d => bg(setDoc(r, d)), update: d => bg(updateDoc(r, d)), delete: () => bg(deleteDoc(r))});
  const Q = (q, c) => ({
    orderBy: (f, dir) => Q(query(q, orderBy(f, dir || "asc")), c),
    limit: n => Q(query(q, limit(n)), c),
    onSnapshot: (next, err) => onSnapshot(q, next, err),
    doc: id => D(id ? doc(c, id) : doc(c)),
    add: d => bg(setDoc(doc(c), d))
  });
  return {collection: n => { const c = collection(fs, n); return Q(c, c); }, doc: p => D(doc(fs, p))};
}
