import React, { useState, useEffect } from 'react';
import { settings as settingsApi } from '../api/index.js';
import { useNotification } from '../App.jsx';

function SettingsSection({ title, description, fields, values, onChange, onTest, testing }) {
  return (
    <div className="settings-section">
      <div className="settings-section-header">
        <h2>{title}</h2>
        {description && <p className="muted">{description}</p>}
      </div>
      {fields.map(({ key, label, placeholder, type = 'text' }) => (
        <div className="form-group" key={key}>
          <label>{label}</label>
          <input
            type={type}
            placeholder={placeholder}
            value={values[key] || ''}
            onChange={(e) => onChange(key, e.target.value)}
            autoComplete="off"
          />
        </div>
      ))}
      <button className="btn btn-secondary" onClick={onTest} disabled={testing}>
        {testing ? 'Testing...' : 'Test Connection'}
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const notify = useNotification();
  const [config, setConfig] = useState({ tmdb: {}, radarr: {}, plex: {} });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState({ tmdb: false, radarr: false, plex: false });

  useEffect(() => {
    settingsApi.get().then(setConfig).catch((err) => notify(err.message, 'error'));
  }, []);

  function handleChange(service, key, value) {
    setConfig((c) => ({ ...c, [service]: { ...c[service], [key]: value } }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await settingsApi.save(config);
      notify('Settings saved!', 'success');
    } catch (err) {
      notify('Failed to save: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleTest(service, testFn) {
    setTesting((t) => ({ ...t, [service]: true }));
    try {
      // Save first so the test uses the current form values
      await settingsApi.save(config);
      await testFn();
      notify(`${service.toUpperCase()} connection successful!`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setTesting((t) => ({ ...t, [service]: false }));
    }
  }

  return (
    <div className="settings-page">
      <SettingsSection
        title="TMDB"
        description="The Movie Database — used for movie search and metadata."
        fields={[{ key: 'apiKey', label: 'API Key', placeholder: 'Your TMDB API v3 key' }]}
        values={config.tmdb}
        onChange={(key, val) => handleChange('tmdb', key, val)}
        onTest={() => handleTest('tmdb', settingsApi.testTmdb)}
        testing={testing.tmdb}
      />
      <SettingsSection
        title="Radarr"
        description="Radarr handles downloading movies via your torrent/usenet client."
        fields={[
          { key: 'url', label: 'URL', placeholder: 'http://localhost:7878' },
          { key: 'apiKey', label: 'API Key', placeholder: 'Found in Radarr → Settings → General' },
        ]}
        values={config.radarr}
        onChange={(key, val) => handleChange('radarr', key, val)}
        onTest={() => handleTest('radarr', settingsApi.testRadarr)}
        testing={testing.radarr}
      />
      <SettingsSection
        title="Plex"
        description="Plex Media Server — library scans are triggered after downloads complete."
        fields={[
          { key: 'url', label: 'URL', placeholder: 'http://localhost:32400' },
          {
            key: 'token',
            label: 'Token',
            placeholder: 'Your Plex authentication token',
            type: 'password',
          },
        ]}
        values={config.plex}
        onChange={(key, val) => handleChange('plex', key, val)}
        onTest={() => handleTest('plex', settingsApi.testPlex)}
        testing={testing.plex}
      />
      <div className="settings-footer">
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>
    </div>
  );
}
