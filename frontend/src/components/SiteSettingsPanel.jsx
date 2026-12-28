import { useEffect, useRef, useState } from 'react';
import { api, resolveAssetUrl } from '../api/client';
import { useSettings } from '../context/SettingsContext';
import { formatBytes, optimizeLogoFile } from '../utils/image';
import { BrandLogo } from './BrandLogo';
import { useToast } from './Toast';

export function SiteSettingsPanel() {
  const { settings, setSettingsData } = useSettings();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [appName, setAppName] = useState(settings.appName || '');
  const [appDescription, setAppDescription] = useState(settings.appDescription || '');
  const [developedBy, setDevelopedBy] = useState(settings.developedBy || '');

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [optimizeInfo, setOptimizeInfo] = useState('');
  const [optimizing, setOptimizing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAppName(settings.appName || '');
    setAppDescription(settings.appDescription || '');
    setDevelopedBy(settings.developedBy || '');
  }, [settings.appName, settings.appDescription, settings.developedBy]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const effectiveLogoUrl = removeLogo
    ? ''
    : logoPreview || (settings.logoUrl ? resolveAssetUrl(settings.logoUrl) : '');

  const handleSelectLogo = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    setOptimizing(true);
    setOptimizeInfo('');
    try {
      const res = await optimizeLogoFile(rawFile, 512);
      setLogoFile(res.file);
      setRemoveLogo(false);
      if (res.optimized) {
        setOptimizeInfo(
          `Đã tự tối ưu ảnh: ${formatBytes(res.originalSize)} → ${formatBytes(res.optimizedSize)} (${res.dimensions})`
        );
      } else {
        setOptimizeInfo(`Giữ nguyên ảnh vector SVG (${formatBytes(res.originalSize)})`);
      }
      showToast('Đã tự động tối ưu Logo & Favicon', 'success');
    } catch (err) {
      showToast(err.message || 'Không thể xử lý ảnh logo', 'error');
    } finally {
      setOptimizing(false);
    }
  };

  const handleResetLogo = () => {
    setLogoFile(null);
    setRemoveLogo(true);
    setOptimizeInfo('Sẽ khôi phục biểu tượng mặc định sau khi bấm Lưu.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!appName.trim()) {
      showToast('Vui lòng nhập tên phần mềm.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('appName', appName.trim());
    formData.append('appDescription', appDescription.trim());
    formData.append('developedBy', developedBy.trim());
    if (logoFile) {
      formData.append('logoFile', logoFile);
    } else if (removeLogo) {
      formData.append('removeLogo', 'true');
    }

    setSaving(true);
    try {
      const res = await api.updateSettings(formData);
      setSettingsData(res.settings);
      setLogoFile(null);
      setRemoveLogo(false);
      setOptimizeInfo('');
      showToast('Đã lưu cài đặt thương hiệu & giao diện', 'success');
    } catch (err) {
      showToast(err.message || 'Không thể lưu cài đặt', 'error');
    } finally {
      setSaving(false);
    }
  };

  const year = new Date().getFullYear();

  return (
    <form className="settings-grid" onSubmit={handleSubmit}>
      {/* Logo & Favicon Card */}
      <div className="settings-card">
        <div className="settings-card-head">
          <h2 className="settings-card-title">Logo &amp; Favicon (dùng chung)</h2>
          <p className="settings-card-desc">
            Tải lên ảnh bất kỳ kích thước nào — hệ thống tự động nén và tối ưu sắc nét cho cả Logo trên Header lẫn Favicon trên tab trình duyệt.
          </p>
        </div>

        <div className="logo-preview-showcase">
          <div className="logo-preview-item">
            <div className="logo-preview-caption">Logo trên Header</div>
            <div className="logo-header-mock">
              <BrandLogo logoUrl={effectiveLogoUrl} alt={appName || 'Logo'} />
              <div style={{ minWidth: 0 }}>
                <div className="brand-title" style={{ fontSize: 14 }}>
                  {appName || 'Cổng Thi & Zoom'}
                </div>
                <div className="brand-subtitle" style={{ fontSize: 11 }}>
                  {appDescription || 'Tra cứu chuyên khoa & phòng thi'}
                </div>
              </div>
            </div>
          </div>

          <div className="logo-preview-item">
            <div className="logo-preview-caption">Favicon trên tab trình duyệt</div>
            <div className="browser-tab-mock">
              {effectiveLogoUrl ? (
                <img src={effectiveLogoUrl} alt="Favicon" className="browser-tab-favicon" />
              ) : (
                <span className="browser-tab-favicon-default" aria-hidden="true" />
              )}
              <span className="browser-tab-title">{appName || 'Cổng Thi & Zoom'}</span>
            </div>
          </div>
        </div>

        <div className="logo-upload-actions">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={optimizing}
            onClick={() => fileInputRef.current?.click()}
          >
            {optimizing ? 'Đang tối ưu ảnh...' : 'Chọn ảnh Logo / Favicon'}
          </button>
          {(effectiveLogoUrl || settings.logoUrl) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleResetLogo}
            >
              Dùng logo mặc định
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleSelectLogo}
          />
        </div>

        {optimizeInfo && <div className="settings-optimize-pill">{optimizeInfo}</div>}
      </div>

      {/* Software Name, Description & Footer Card */}
      <div className="settings-card">
        <div className="settings-card-head">
          <h2 className="settings-card-title">Thông tin phần mềm &amp; Footer</h2>
          <p className="settings-card-desc">
            Tùy chỉnh tên hệ thống, mô tả ngắn dưới logo và thông tin đơn vị phát triển hiển thị cố định ở chân trang.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="setting-app-name">
              Tên phần mềm <span className="req">*</span>
            </label>
            <input
              id="setting-app-name"
              type="text"
              className="form-control"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="VD: Cổng Thi Bác Sĩ 2026"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="setting-app-desc">
              Mô tả ngắn
            </label>
            <input
              id="setting-app-desc"
              type="text"
              className="form-control"
              value={appDescription}
              onChange={(e) => setAppDescription(e.target.value)}
              placeholder="VD: Hệ thống tra cứu chuyên khoa & phòng Zoom dự thi"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="setting-dev-by">
              Phát triển bởi (hiển thị ở Footer)
            </label>
            <input
              id="setting-dev-by"
              type="text"
              className="form-control"
              value={developedBy}
              onChange={(e) => setDevelopedBy(e.target.value)}
              placeholder="VD: QA Stories / Phòng CNTT"
            />
          </div>

          <div className="footer-preview-box">
            <div className="logo-preview-caption" style={{ marginBottom: 6 }}>
              Xem trước Footer
            </div>
            <div className="footer-preview-text">
              Copyright &copy; {year} <strong>{appName || 'Cổng Thi & Zoom'}</strong>.
              {developedBy.trim() ? (
                <>
                  {' '}
                  Phát triển bởi <strong>{developedBy.trim()}</strong>
                </>
              ) : null}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="submit" className="btn btn-primary" disabled={saving || optimizing}>
              {saving ? 'Đang lưu cài đặt...' : 'Lưu cài đặt'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
