// ⭐ IMPOSTAZIONI DEL BABBO NATALE SEGRETO
// Qui si cambiano date, budget e collegamento a Firebase. Non serve toccare altro.

// 1) Incolla qui la configurazione che Firebase ti dà
//    (Console Firebase → Impostazioni progetto → Le tue app → icona </> → "firebaseConfig").
export const FIREBASE = {
  apiKey: 'AIzaSyBEeIGh3lWyz2ClRsqQVFBWqymxDvwHaAw',
  authDomain: 'secret-santa-afterwork.firebaseapp.com',
  projectId: 'secret-santa-afterwork',
  storageBucket: 'secret-santa-afterwork.firebasestorage.app',
  messagingSenderId: '927760478953',
  appId: '1:927760478953:web:761198e36bc64c45587678',
};

// 2) Fine delle iscrizioni (ora svizzera, +01:00 d'inverno).
//    Appena passa questa data il sito fa il sorteggio e ognuno vede il suo nome.
//    ⚠️ Se la cambi, cambiala anche in firestore.rules (vedi LEGGIMI.md).
export const CHIUSURA = '2026-12-22T23:59:59+01:00';

// 3) Budget massimo del regalo e altri testi
export const BUDGET = '15 CHF';
export const TITOLO = 'Babbo Natale segreto';
