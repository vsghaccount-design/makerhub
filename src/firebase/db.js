import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import firebaseConfig from './config';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Projects
export const subscribeToProjects = (callback) => {
  return onSnapshot(collection(db, 'projects'), (snapshot) => {
    const projects = {};
    snapshot.forEach(doc => { projects[doc.id] = { id: doc.id, ...doc.data() }; });
    callback(projects);
  });
};

export const saveProject = async (project) => {
  await setDoc(doc(db, 'projects', project.id), project);
};

export const deleteProject = async (id) => {
  await deleteDoc(doc(db, 'projects', id));
};

// Saved Ideas
export const subscribeToIdeas = (callback) => {
  return onSnapshot(collection(db, 'savedIdeas'), (snapshot) => {
    const ideas = {};
    snapshot.forEach(doc => { ideas[doc.id] = { id: doc.id, ...doc.data() }; });
    callback(ideas);
  });
};

export const saveIdea = async (idea) => {
  await setDoc(doc(db, 'savedIdeas', idea.id), idea);
};

export const deleteIdea = async (id) => {
  await deleteDoc(doc(db, 'savedIdeas', id));
};

// Chat history per project/subchat
export const saveChatHistory = async (projectId, chatKey, messages) => {
  await setDoc(doc(db, 'chats', `${projectId}_${chatKey}`), { messages });
};

export const getChatHistory = async (projectId, chatKey) => {
  const snap = await getDoc(doc(db, 'chats', `${projectId}_${chatKey}`));
  return snap.exists() ? snap.data().messages : [];
};

export const exportAllData = async () => {
  const projectsSnap = await getDocs(collection(db, 'projects'));
  const ideasSnap = await getDocs(collection(db, 'savedIdeas'));
  const projects = {};
  const ideas = {};
  projectsSnap.forEach(d => { projects[d.id] = d.data(); });
  ideasSnap.forEach(d => { ideas[d.id] = d.data(); });
  return { projects, ideas, exportedAt: new Date().toISOString() };
};
