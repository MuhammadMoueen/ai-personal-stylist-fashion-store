from pathlib import PurePosixPath

from cloudinary_storage.storage import MediaCloudinaryStorage


IMAGE_SUFFIXES = {".jpg", ".jpeg", ".webp", ".png", ".gif", ".bmp", ".tif", ".tiff", ".ico"}


class ProjectMediaCloudinaryStorage(MediaCloudinaryStorage):
    def delete(self, name):
        normalized_name = self._normalise_name(name)
        public_id = self._prepend_prefix(normalized_name)
        suffix = PurePosixPath(normalized_name).suffix.lower()
        if suffix in IMAGE_SUFFIXES:
            public_id = public_id[: -len(suffix)]
        return super().delete(public_id)
