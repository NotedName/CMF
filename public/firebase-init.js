// The one place Firebase is set up. Every page loads this file as a module.
// Pages and script.js use the Firebase functions below as globals (window.auth, window.getDocs, ...).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js';
import {
  getAuth, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, sendPasswordResetEmail,
  sendEmailVerification, onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser
} from 'https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js';
import {
  getFirestore, collection, getDocs, getDoc, setDoc, updateDoc, deleteDoc, doc, query, orderBy, addDoc, where,
  limit, startAfter, getCountFromServer, writeBatch, serverTimestamp, Timestamp
} from 'https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyD_35ndCAFRu4tkyyK6jliIS8l3QqGVgK8",
  authDomain: "cmf-mcs.firebaseapp.com",
  projectId: "cmf-mcs",
  storageBucket: "cmf-mcs.firebasestorage.app",
  messagingSenderId: "156302336546",
  appId: "1:156302336546:web:373c1b25d24c4a9131e07b",
  measurementId: "G-PJY3RN9XLH"
};

const app = initializeApp(firebaseConfig);

Object.assign(window, {
  auth: getAuth(app),
  db: getFirestore(app),
  signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, sendPasswordResetEmail,
  sendEmailVerification, onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser,
  collection, getDocs, getDoc, setDoc, updateDoc, deleteDoc, doc, query, orderBy, addDoc, where,
  limit, startAfter, getCountFromServer, writeBatch, serverTimestamp, Timestamp
});
