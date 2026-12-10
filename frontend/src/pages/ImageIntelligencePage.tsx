import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  ImagePlus,
  Loader2,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';
import type { ImageAnalysisResult } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const ImageIntelligencePage: React.FC<{ onIncidentSaved: () => void }> = ({
  onIncidentSaved,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [location, setLocation] = useState('Rivergate North');
  const [disasterType, setDisasterType] = useState('Flood');
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<ImageAnalysisResult | null>(null);
  const [history, setHistory] = useState<ImageAnalysisResult[]>([]);

  useEffect(() => {
    api.getImageHistory().then((res) => setHistory(res.items)).catch(console.error);
  }, []);

  const handleFileSelect = (selected: File | null) => {
    setError('');
    setSavedMsg('');
    if (!selected) return;
    const ext = selected.name.split('.').pop()?.toLowerCase() || '';
    if (!['jpg', 'jpeg', 'png'].includes(ext)) {
      setError('Unsupported file format. Please upload a JPG, JPEG, or PNG image.');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB limit.');
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a disaster image first.');
      return;
    }
    setAnalyzing(true);
    setError('');
    setSavedMsg('');
    try {
      const res = await api.analyzeImage(file, location, disasterType);
      setResult(res);
      setHistory((prev) => [res, ...prev]);
    } catch (err: any) {
      setError(err.message || 'Image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveIncident = async () => {
    if (!result) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.saveAnalyzedIncident({
        analysis_id: result.analysis_id,
        location: result.location,
        detected_disaster_type: result.detected_disaster_type,
        severity_level: result.severity_level,
        damage_assessment: result.damage_assessment,
        identified_hazards: result.identified_hazards,
        people_affected: 450,
      });
      setSavedMsg(res.message);
      onIncidentSaved();
    } catch (err: any) {
      setError(err.message || 'Failed to save incident.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Disaster Image Intelligence</h1>
        <p className="text-xs text-slate-400">
          Upload satellite, drone, or field photos (JPG, JPEG, PNG) for Gemini Vision damage assessment or clearly labeled Demo Mode inspection.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload & Form */}
        <form
          onSubmit={handleAnalyze}
          className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5 space-y-4"
        >
          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-slate-700 hover:border-cyan-500/60 bg-[#111A2E]/60 p-6 text-center transition">
            <input
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
            />
            {previewUrl ? (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="Disaster preview"
                  className="mx-auto max-h-60 rounded-xl object-contain border border-slate-700"
                />
                <p className="text-xs text-cyan-300 font-medium">{file?.name}</p>
              </div>
            ) : (
              <div className="py-6 space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
                  <ImagePlus className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-white">
                  Click to upload disaster photograph
                </p>
                <p className="text-xs text-slate-400">Supports JPG, JPEG, PNG up to 10 MB</p>
              </div>
            )}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Affected Location
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Rivergate North"
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Reported Disaster Type
              </label>
              <select
                value={disasterType}
                onChange={(e) => setDisasterType(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Flood">Flood</option>
                <option value="Earthquake">Earthquake</option>
                <option value="Cyclone">Cyclone</option>
                <option value="Landslide">Landslide</option>
                <option value="Infrastructure Damage">Infrastructure Damage</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <FileWarning className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={analyzing || !file}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Image...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Submit for AI Analysis
              </>
            )}
          </button>
        </form>

        {/* Analysis Output Panel */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5 flex flex-col justify-between">
          {result ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                    result.analysis_mode === 'gemini_live'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {result.analysis_mode === 'gemini_live'
                    ? 'Live Gemini Vision AI'
                    : 'Demo Mode (Simulated Analysis)'}
                </span>
                <StatusBadge value={result.severity_level} />
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>{result.disclaimer}</span>
              </div>

              <div>
                <div className="text-xs text-slate-400">Detected Disaster Type</div>
                <div className="text-base font-bold text-white mt-0.5">
                  {result.detected_disaster_type}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Damage Assessment</div>
                <p className="mt-1 text-sm text-slate-200 leading-relaxed">
                  {result.damage_assessment}
                </p>
              </div>

              {result.confidence_percent !== null && (
                <div>
                  <div className="text-xs text-slate-400">Model Confidence</div>
                  <div className="text-sm font-semibold text-cyan-300">
                    {result.confidence_percent}%
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Identified Hazards
                </div>
                <ul className="space-y-1">
                  {result.identified_hazards.map((h, i) => (
                    <li
                      key={i}
                      className="text-xs text-orange-200 bg-orange-500/10 border border-orange-500/20 rounded-lg px-2.5 py-1.5"
                    >
                      • {h}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Recommended Response Actions
                </div>
                <ul className="space-y-1">
                  {result.recommended_actions.map((act, i) => (
                    <li
                      key={i}
                      className="text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-2.5 py-1.5"
                    >
                      {i + 1}. {act}
                    </li>
                  ))}
                </ul>
              </div>

              {savedMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {savedMsg}
                </div>
              )}

              <button
                onClick={handleSaveIncident}
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving Incident...' : 'Save Analyzed Incident to System'}
              </button>
            </div>
          ) : (
            <div className="my-auto py-12 text-center space-y-2">
              <Sparkles className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No Image Analyzed Yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Upload a disaster photo on the left and submit it to inspect structural damage, road blockages, and recommended actions.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Analysis History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Recent Image Analyses</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.analysis_id}
                onClick={() => setResult(item)}
                className="text-left rounded-xl border border-slate-800 bg-[#111A2E]/70 p-3 hover:border-cyan-500/40 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-cyan-300">{item.analysis_id}</span>
                  <StatusBadge value={item.severity_level} />
                </div>
                <div className="mt-1.5 text-xs font-semibold text-white truncate">
                  {item.detected_disaster_type}
                </div>
                <div className="text-[11px] text-slate-400">
                  {item.location} • {item.analysis_mode === 'gemini_live' ? 'Gemini AI' : 'Demo Mode'}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
