import { api } from './api';

export async function uploadPondPhoto(photo, pondId) {
  const uri = typeof photo === 'string' ? photo : photo?.uri;
  if (!uri) {
    throw new Error('Bạn chưa chọn ảnh');
  }

  const mimeType = typeof photo === 'object' && photo?.mimeType?.startsWith('image/')
    ? photo.mimeType
    : 'image/jpeg';
  const extension = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
  const formData = new FormData();

  formData.append('photo', {
    uri,
    name: typeof photo === 'object' && photo?.fileName
      ? photo.fileName
      : `pond-${pondId}.${extension}`,
    type: mimeType,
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
