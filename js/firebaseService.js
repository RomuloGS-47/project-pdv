import { setState, getState } from './state.js';
import { renderAll, showModal } from './ui.js';

let db, auth;
let firebase;

export async function initFirebase() {
    try {
        const configModule = await import('../firebase-config.js');
        const firebaseAppModule = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js");
        const firebaseAuthModule = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js");
        const firestoreModule = await import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js");

        firebase = {
            initializeApp: firebaseAppModule.initializeApp,
            getAuth: firebaseAuthModule.getAuth,
            signInAnonymously: firebaseAuthModule.signInAnonymously,
            getFirestore: firestoreModule.getFirestore,
            doc: firestoreModule.doc,
            setDoc: firestoreModule.setDoc,
            onSnapshot: firestoreModule.onSnapshot,
            collection: firestoreModule.collection,
            query: firestoreModule.query,
            where: firestoreModule.where,
            Timestamp: firestoreModule.Timestamp,
            runTransaction: firestoreModule.runTransaction,
        };

        const app = firebase.initializeApp(configModule.firebaseConfig);
        db = firebase.getFirestore(app);
        auth = firebase.getAuth(app);
        setState({ appId: configModule.firebaseConfig.appId });

        const { user } = await firebase.signInAnonymously(auth);
        setState({ userId: user.uid });
        return user;
    } catch (error) {
        console.warn("Falha na inicialização do Firebase:", error);
        setState({ isLocalTestMode: true });
        return null;
    }
}

const getCollectionPath = (name) => `/artifacts/${getState().appId}/public/data/${name}`;

// A integração exige regras próprias de autorização. Não habilite gravação geral
// para usuários anônimos; a demonstração local independe do Firebase.

export function listenToEstoque() {
    firebase.onSnapshot(firebase.collection(db, getCollectionPath('estoque')), (snapshot) => {
        const estoque = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setState({ estoque });
        renderAll();
    });
}

export function listenToVendasDiarias() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const q = firebase.query(firebase.collection(db, getCollectionPath('vendas')), firebase.where('timestamp', '>=', firebase.Timestamp.fromDate(today)));
    firebase.onSnapshot(q, (snapshot) => {
        const vendas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setState({ vendas });
        renderAll();
    });
}

export async function saveProductToFirebase(nome, valor, quantidade) {
    try {
        await firebase.setDoc(firebase.doc(db, getCollectionPath('estoque'), nome), { nome, valor, quantidade });
        showModal("Sucesso", `Produto '${nome}' salvo!`);
    } catch (e) {
        showModal("Erro", "Falha ao salvar o produto.");
    }
}

export async function finalizeSaleInFirebase(venda, carrinho) {
    const vendaRef = firebase.doc(firebase.collection(db, getCollectionPath('vendas')));
    await firebase.runTransaction(db, async transaction => {
        const produtos = await Promise.all(carrinho.map(async item => {
            const ref = firebase.doc(db, getCollectionPath('estoque'), item.id);
            const snapshot = await transaction.get(ref);
            const atual = snapshot.data();
            if (!atual || !Number.isSafeInteger(atual.quantidade) ||
                atual.quantidade < item.quantidade || atual.valor !== item.valor) {
                throw Object.assign(new Error('Produto alterado no estoque'), { code: 'estoque-alterado' });
            }
            return { ref, saldo: atual.quantidade - item.quantidade };
        }));
        for (const produto of produtos) transaction.update(produto.ref, { quantidade: produto.saldo });
        transaction.set(vendaRef, venda);
    });
}

export function getFirebaseTimestamp() {
    return firebase.Timestamp.now();
}