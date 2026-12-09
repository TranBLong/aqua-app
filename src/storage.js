import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app, auth } from './firebase';

const storage = getStorage(app);

export async function uploadPondPhoto(uri, pondId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Bạn chưa đăng nhập');

  const response = await fetch(uri);
  const blob = await response.blob();
  const imageRef = ref(storage, `ponds/${user.uid}/${pondId}.jpg`);

  await uploadBytes(imageRef, blob, { contentType: 'image/jpeg' });
  return getDownloadURL(imageRef);
}
