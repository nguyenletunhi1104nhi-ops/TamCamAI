# SheetJS Community Edition

`xlsx-0.20.3.tgz` được tải từ CDN chính thức ngày 14/12/2026:

https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz

Tài liệu nhà cung cấp: https://docs.sheetjs.com/docs/getting-started/installation/nodejs/

- Package/version: `xlsx@0.20.3`.
- License: Apache-2.0; nội dung LICENSE nằm trong tarball và package được cài.
- SHA256: `8dc73fc3b00203e72d176e85b50938627c7b086e607c682e8d3c22c02bb99fe8`.
- Lockfile giữ SHA512 integrity và dependency dùng `file:vendor/xlsx-0.20.3.tgz` để tái lập bản cài, không phụ thuộc npm `xlsx` 0.18.5 cũ.
- Đã kiểm tra đường dẫn archive không có traversal/symlink và package.json đúng tên/version trước cài. Install scripts bị tắt.
- Provenance đầy đủ: `artifacts/stabilization/2026-12-14/xlsx-provenance.json`. Không bỏ qua regression/parser limits chỉ vì đã đổi package.
