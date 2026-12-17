import { api } from './api';

export async function uploadPondPhoto(uri, pondId) {
  if (!uri) {
    throw new Error('Bạn chưa chọn ảnh');
  }

  const formData = new FormData();

  formData.append('photo', {
    uri,
    name: `pond-${pondId}.jpg`,
    type: 'image/jpeg',
  });

  const result = await api(`/upload/ponds/${pondId}/photo`, {
    method: 'POST',
    body: formData,
    isFormData: true,
  });

  if (!result?.photoUrl) {
    throw new Error('Upload ảnh thất bại: không nhận được URL ảnh');
  }

  return result.photoUrl;
}
