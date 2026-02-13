
import { initializeApp, FirebaseApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  Auth,
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import { getFirestore, Firestore, collection, doc, setDoc, deleteDoc, onSnapshot, query, orderBy, writeBatch } from 'firebase/firestore';
import { getStorage, FirebaseStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Material, Transaction, Supplier } from '../types';
import { logger } from '../utils/logger';

// 기본 설정값 초기화 (사용자 입력값 사용)
const DEFAULT_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  measurementId: ""
};

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;
let storage: FirebaseStorage | undefined;

// 로그인 시도 중복 방지
let signInPromise: Promise<User | null> | null = null;

const attemptSignIn = async (): Promise<User | null> => {
    if (!auth) return null;
    
    // 이미 로그인되어 있는지 확인
    try {
        await auth.authStateReady();
        if (auth.currentUser) {
            return auth.currentUser;
        }
    } catch (e) {
        console.warn("Auth state check failed", e);
    }

    if (signInPromise) return signInPromise;

    signInPromise = new Promise((resolve) => {
        // 자동 익명 로그인 시도 (설정이 허용된 경우)
        signInAnonymously(auth!)
            .then((cred) => {
                logger.log("Signed in anonymously:", cred.user.uid);
                resolve(cred.user);
            })
            .catch((error) => {
                // 익명 로그인이 활성화되지 않았거나 실패한 경우
                // 사용자가 직접 로그인 버튼을 통해 로그인해야 함
                logger.log("Auto-login skipped or failed (Authentication required)");
                resolve(null);
            })
            .finally(() => {
                signInPromise = null;
            });
    });
    
    return signInPromise;
};

// 인증 상태 보장 헬퍼
const ensureAuth = async () => {
  if (!auth) return;
  if (!auth.currentUser) {
      await attemptSignIn();
  }
};

// --- Email/Password Auth Functions ---

export const signUpUser = async (email: string, password: string): Promise<User> => {
  if (!auth) throw new Error("Auth not initialized");
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const signInUser = async (email: string, password: string): Promise<User> => {
  if (!auth) throw new Error("Auth not initialized");
  await setPersistence(auth, browserLocalPersistence);
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const signOutUser = async (): Promise<void> => {
  if (!auth) throw new Error("Auth not initialized");
  await signOut(auth);
};

export const subscribeToAuthChange = (callback: (user: User | null) => void) => {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
};

// -------------------------------------

export const initFirebase = async (config: Record<string, string> = DEFAULT_CONFIG) => {
  try {
    // 설정값이 없거나 apiKey가 비어있으면 초기화하지 않고 false 반환 (로컬 모드 유지)
    if (!config || !config.apiKey) {
        return false;
    }

    // 프로젝트가 변경된 경우 재초기화 로직
    if (app) {
        const currentProjectId = app.options.projectId;
        const newProjectId = config.projectId;
        
        if (currentProjectId !== newProjectId) {
            logger.log("Switching Firebase project...");
            try {
              await deleteApp(app);
            } catch (e) {
              console.warn("Failed to delete existing app:", e);
            }
            app = undefined;
            auth = undefined;
            db = undefined;
            storage = undefined;
        } else {
            // 이미 같은 프로젝트로 초기화되어 있음
            return true;
        }
    }

    if (!app) {
      app = initializeApp(config);

      auth = getAuth(app);
      db = getFirestore(app);
      storage = getStorage(app);
      
      try {
        await setPersistence(auth, browserLocalPersistence);
      } catch (e) {
        console.warn("Auth persistence setting failed:", e);
      }

      await attemptSignIn();

      logger.log("Firebase initialized successfully");
      return true;
    }
    return true;
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    return false;
  }
};

export const isFirebaseInitialized = () => !!app;

// 데이터 정제 (undefined 값 제거)
const sanitizeData = <T>(data: T): T => {
  const removeUndefined = (obj: unknown): unknown => {
    if (Array.isArray(obj)) {
      return obj.map(removeUndefined);
    }
    if (obj !== null && typeof obj === 'object') {
      const newObj: Record<string, unknown> = {};
      Object.keys(obj as Record<string, unknown>).forEach(key => {
        const value = (obj as Record<string, unknown>)[key];
        if (value !== undefined) {
          newObj[key] = removeUndefined(value);
        }
      });
      return newObj;
    }
    return obj;
  };
  return removeUndefined(data) as T;
};

// --- Data Sync ---

export const subscribeToMaterials = (
    callback: (data: Material[]) => void, 
    onError?: (error: unknown) => void
) => {
  if (!db) return () => {};
  const q = query(collection(db, 'materials'));
  return onSnapshot(q, (snapshot) => {
    const materials = snapshot.docs.map(doc => doc.data() as Material);
    callback(materials);
  }, (error) => {
    if (onError) onError(error);
  });
};

export const subscribeToTransactions = (
    callback: (data: Transaction[]) => void,
    onError?: (error: unknown) => void
) => {
  if (!db) return () => {};
  const q = query(collection(db, 'transactions'), orderBy('date', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const transactions = snapshot.docs.map(doc => doc.data() as Transaction);
    callback(transactions);
  }, (error) => {
    if (onError) onError(error);
  });
};

export const subscribeToSuppliers = (
    callback: (data: Supplier[]) => void,
    onError?: (error: unknown) => void
) => {
  if (!db) return () => {};
  const q = query(collection(db, 'suppliers'));
  return onSnapshot(q, (snapshot) => {
    const suppliers = snapshot.docs.map(doc => doc.data() as Supplier);
    callback(suppliers);
  }, (error) => {
    if (onError) onError(error);
  });
};

// --- Write Operations ---

export const saveMaterialToCloud = async (material: Material) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  await setDoc(doc(db, 'materials', material.id), sanitizeData(material));
};

export const deleteMaterialFromCloud = async (id: string) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  await deleteDoc(doc(db, 'materials', id));
};

export const saveTransactionToCloud = async (transaction: Transaction) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  await setDoc(doc(db, 'transactions', transaction.id), sanitizeData(transaction));
};

export const deleteTransactionFromCloud = async (id: string) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  await deleteDoc(doc(db, 'transactions', id));
};

export const deleteBatchTransactions = async (ids: string[]) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  const MAX_BATCH_SIZE = 450;
  for (let i = 0; i < ids.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = ids.slice(i, i + MAX_BATCH_SIZE);
    chunk.forEach(id => {
        batch.delete(doc(db!, 'transactions', id));
    });
    await batch.commit();
  }
};

export const saveSupplierToCloud = async (supplier: Supplier) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  await setDoc(doc(db, 'suppliers', supplier.id), sanitizeData(supplier));
};

export const deleteSupplierFromCloud = async (id: string) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  await deleteDoc(doc(db, 'suppliers', id));
};

export const saveBatchData = async (materials: Material[], transactions: Transaction[], suppliers: Supplier[] = []) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  
  const MAX_BATCH_SIZE = 450;
  const allOps = [
    ...materials.map(m => ({ type: 'material', data: m })),
    ...transactions.map(t => ({ type: 'transaction', data: t })),
    ...suppliers.map(s => ({ type: 'supplier', data: s }))
  ];

  for (let i = 0; i < allOps.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = allOps.slice(i, i + MAX_BATCH_SIZE);
    
    chunk.forEach(op => {
      if (op.type === 'material') {
        const m = op.data as Material;
        batch.set(doc(db!, 'materials', m.id), sanitizeData(m));
      } else if (op.type === 'transaction') {
        const t = op.data as Transaction;
        batch.set(doc(db!, 'transactions', t.id), sanitizeData(t));
      } else if (op.type === 'supplier') {
        const s = op.data as Supplier;
        batch.set(doc(db!, 'suppliers', s.id), sanitizeData(s));
      }
    });
    
    await batch.commit();
  }
};

export const updateBatchMaterials = async (ids: string[], updates: Partial<Material>) => {
  if (!db) throw new Error("Database not initialized");
  await ensureAuth();
  
  const MAX_BATCH_SIZE = 450;
  for (let i = 0; i < ids.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunkIds = ids.slice(i, i + MAX_BATCH_SIZE);
    const sanitizedUpdates = sanitizeData(updates);

    chunkIds.forEach(id => {
      batch.update(doc(db!, 'materials', id), sanitizedUpdates);
    });

    await batch.commit();
  }
};

// --- Storage Operations ---

export const uploadFileToCloud = async (file: File, path: string = 'images'): Promise<string> => {
  if (!storage) throw new Error("Storage not initialized");
  
  // 1. Attempt Auth if not logged in
  if (!auth?.currentUser) {
      try {
          await attemptSignIn();
      } catch (e) { 
          console.warn("Auth attempt failed in upload", e);
      }
  }

  // 2. Verify Auth Status
  if (!auth?.currentUser) {
      throw new Error("파일 업로드 실패: 로그인이 필요합니다.\n화면 좌측 메뉴의 '로그인' 버튼을 눌러 로그인해주세요.");
  }
  
  // 3. Force token refresh to ensure permissions are up to date
  try {
      await auth.currentUser.getIdToken(true);
  } catch (e) {
      console.warn("Token refresh failed:", e);
  }

  const fileName = `${path}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
  const storageRef = ref(storage, fileName);
  
  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error: unknown) {
    console.error("Error uploading file:", error);

    // Storage Permission Error Handling
    const firebaseError = error as { code?: string; message?: string };
    if (firebaseError.code === 'storage/unauthorized') {
        throw new Error("파일 업로드 권한이 없습니다.\n\nFirebase Console > Storage > Rules 탭에서\nallow read, write: if true;\n로 규칙을 수정하거나,\n로그인 상태를 확인해주세요.");
    } else if (firebaseError.code === 'storage/retry-limit-exceeded') {
        throw new Error("업로드 시간이 초과되었습니다. 인터넷 연결을 확인해주세요.");
    } else if (firebaseError.code === 'storage/canceled') {
        throw new Error("업로드가 취소되었습니다.");
    }

    throw new Error(`파일 업로드 오류: ${error instanceof Error ? error.message : String(error)}`);
  }
};
