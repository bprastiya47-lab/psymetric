import { useRef, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  Upload,
  ClipboardPaste,
  Database,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
} from 'lucide-react';
import type { DataRow, Dataset } from '../utils/statistics';
import { buildDataset, generatePsychologySampleDataset } from '../utils/statistics';

interface DataInputPanelProps {
  dataset: Dataset | null;
  onDatasetLoaded: (dataset: Dataset) => void;
  onClearDataset: () => void;
}

export function DataInputPanel({
  dataset,
  onDatasetLoaded,
  onClearDataset,
}: DataInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(true);

  const processFile = (file: File) => {
    setErrorMsg(null);
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
      Papa.parse<DataRow>(file, {
        header: true,
        skipEmptyLines: 'greedy',
        dynamicTyping: false,
        complete: (results) => {
          const fields = results.meta.fields ?? [];
          if (fields.length === 0 || results.data.length === 0) {
            setErrorMsg('Berkas CSV kosong atau tidak memiliki baris header yang valid.');
            return;
          }
          onDatasetLoaded(buildDataset(file.name, fields, results.data));
          setPreviewExpanded(true);
        },
        error: (err) => {
          setErrorMsg(`Gagal membaca berkas CSV: ${err.message}`);
        },
      });
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const buffer = evt.target?.result;
          if (!buffer) {
            setErrorMsg('Berkas Excel tidak dapat dibaca.');
            return;
          }
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheet = workbook.SheetNames[0];
          if (!firstSheet) {
            setErrorMsg('Workbook Excel tidak memiliki lembar kerja (sheet).');
            return;
          }
          const sheet = workbook.Sheets[firstSheet];
          const jsonRows = XLSX.utils.sheet_to_json<DataRow>(sheet, { defval: '' });
          if (jsonRows.length === 0) {
            setErrorMsg('Lembar kerja Excel kosong.');
            return;
          }
          const fields = Object.keys(jsonRows[0]);
          onDatasetLoaded(buildDataset(file.name, fields, jsonRows));
          setPreviewExpanded(true);
        } catch (err) {
          setErrorMsg(
            `Gagal memproses berkas Excel: ${err instanceof Error ? err.message : 'Format tidak dikenali'}`
          );
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setErrorMsg('Format berkas tidak didukung. Gunakan berkas .csv atau .xlsx.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleParsePaste = () => {
    setErrorMsg(null);
    const trimmed = pasteText.trim();
    if (!trimmed) {
      setErrorMsg('Tempelkan data tabel (dengan baris header) terlebih dahulu.');
      return;
    }

    const parsed = Papa.parse<DataRow>(trimmed, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    const fields = parsed.meta.fields ?? [];
    if (fields.length < 2 || parsed.data.length === 0) {
      setErrorMsg(
        'Format tabel tidak dikenali. Pastikan baris pertama adalah nama kolom dan dipisahkan oleh Tab (Excel/Google Sheets) atau koma.'
      );
      return;
    }

    onDatasetLoaded(buildDataset('Data_Tempel_Spreadsheet', fields, parsed.data));
    setPasteMode(false);
    setPasteText('');
    setPreviewExpanded(true);
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    setPasteMode(false);
    onDatasetLoaded(generatePsychologySampleDataset());
    setPreviewExpanded(true);
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`bg-white border transition-colors ${
        isDragging
          ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20 bg-[#F0FDFA]/30'
          : 'border-[#E2E2DE] shadow-[0_4px_20px_rgba(17,18,20,0.03)]'
      }`}
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Header Action Bar */}
      <div className="px-6 py-4 border-b border-[#E2E2DE] flex flex-wrap items-center justify-between gap-4 bg-[#FAFAFA]">
        <div>
          <p className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#0F766E]">
            01 · SUMBER DATA EMPIRIS
          </p>
          <h2 className="font-display font-bold text-xl sm:text-2xl tracking-[-0.025em] text-[#111214] mt-0.5">
            Panel Input &amp; Inspeksi Dataset
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium bg-white text-[#111214] border border-[#D4D4D8] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer min-h-[36px]"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
            Unggah CSV / XLSX
          </button>

          <button
            type="button"
            onClick={() => setPasteMode((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer min-h-[36px] ${
              pasteMode
                ? 'bg-[#111214] text-white border-[#111214]'
                : 'bg-white text-[#111214] border-[#D4D4D8] hover:border-[#0F766E] hover:text-[#0F766E]'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.75} />
            Tempel Tabel
          </button>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#0F766E] text-white border border-[#0F766E] hover:bg-[#115E59] transition-colors cursor-pointer min-h-[36px]"
          >
            <Database className="w-3.5 h-3.5" strokeWidth={1.75} />
            Sampel Psikologi (N=60)
          </button>

          {dataset && (
            <button
              type="button"
              onClick={onClearDataset}
              title="Hapus dataset aktif"
              aria-label="Hapus dataset aktif"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-[#52525B] border border-[#E2E2DE] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer min-h-[36px]"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="px-6 py-3 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center gap-2.5 text-xs text-[#DC2626]"
        >
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Paste Grid Mode */}
      {pasteMode && (
        <div className="p-6 border-b border-[#E2E2DE] bg-[#F5F5F3]/70">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label
              htmlFor="excel-paste-area"
              className="text-xs font-semibold uppercase tracking-wider text-[#111214]"
            >
              Tempel Grid Spreadsheet (Tab-Separated atau CSV dengan Header)
            </label>
            <span className="font-mono-num text-[11px] text-[#52525B]">
              Ctrl+C dari Excel / Google Sheets → Ctrl+V di bawah
            </span>
          </div>
          <textarea
            id="excel-paste-area"
            rows={6}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Responden_ID\tSkor_Stres\tDurasi_Tidur\tQ1\tQ2\tQ3\nR01\t32\t6.5\t4\t4\t3\nR02\t25\t7.5\t3\t2\t3'}
            className="w-full p-3.5 font-mono-num text-xs bg-white border border-[#D4D4D8] focus:outline-none focus:border-[#0F766E] text-[#111214]"
          />
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setPasteMode(false);
                setPasteText('');
              }}
              className="px-4 py-2 rounded-full text-xs font-medium text-[#52525B] border border-[#D4D4D8] bg-white hover:text-[#111214] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleParsePaste}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#115E59] cursor-pointer"
            >
              Proses Data Tabel
            </button>
          </div>
        </div>
      )}

      {/* Active Dataset Telemetry + Collapsible Data Inspector */}
      {dataset ? (
        <div>
          <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 bg-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" strokeWidth={2} />
              <span className="text-sm font-semibold text-[#111214] truncate">
                {dataset.name}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="flex flex-wrap items-center gap-4 font-mono-num text-xs text-[#52525B]">
                <span>
                  N = <strong className="text-[#111214]">{dataset.rows.length}</strong>
                </span>
                <span>
                  Kolom = <strong className="text-[#111214]">{dataset.columns.length}</strong>
                </span>
                <span>
                  Numerik = <strong className="text-[#0F766E]">{dataset.numericColumns.length}</strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPreviewExpanded((prev) => !prev)}
                aria-expanded={previewExpanded}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono-num text-[11px] text-[#52525B] border border-[#E2E2DE] hover:border-[#111214] hover:text-[#111214] transition-colors cursor-pointer"
              >
                {previewExpanded ? (
                  <>
                    Sembunyikan Tabel
                    <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </>
                ) : (
                  <>
                    Inspeksi Data
                    <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </>
                )}
              </button>
            </div>
          </div>

          {previewExpanded && (
            <div className="px-6 pb-5 pt-1 border-t border-[#E2E2DE]">
              <div className="overflow-x-auto border border-[#E2E2DE] mt-3">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F5F5F3] border-b border-[#E2E2DE]">
                      <th className="px-3 py-2 text-left font-mono-num text-[11px] font-medium text-[#71717A] w-10">
                        #
                      </th>
                      {dataset.columns.map((col) => {
                        const isNum = dataset.numericColumns.includes(col);
                        return (
                          <th
                            key={col}
                            className={`px-3 py-2 font-semibold text-[#111214] whitespace-nowrap ${
                              isNum ? 'text-right' : 'text-left'
                            }`}
                          >
                            <span>{col}</span>
                            <span
                              className={`ml-1.5 font-mono-num text-[10px] font-normal px-1.5 py-0.5 rounded border ${
                                isNum
                                  ? 'text-[#0F766E] border-[#0F766E]/30 bg-[#F0FDFA]'
                                  : 'text-[#71717A] border-[#E2E2DE] bg-white'
                              }`}
                            >
                              {isNum ? 'NUM' : 'TXT'}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E2DE]">
                    {dataset.rows.slice(0, 6).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#FAFAFA]">
                        <td className="px-3 py-1.5 font-mono-num text-[#A1A1AA]">{idx + 1}</td>
                        {dataset.columns.map((col) => {
                          const isNum = dataset.numericColumns.includes(col);
                          const val = row[col];
                          return (
                            <td
                              key={col}
                              className={`px-3 py-1.5 whitespace-nowrap ${
                                isNum
                                  ? 'text-right font-mono-num text-[#111214]'
                                  : 'text-left text-[#3F3F46]'
                              }`}
                            >
                              {val !== null && val !== undefined && String(val) !== ''
                                ? String(val)
                                : '—'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {dataset.rows.length > 6 && (
                <p className="mt-2 font-mono-num text-[11px] text-[#71717A]">
                  Menampilkan 6 dari {dataset.rows.length} observasi. Seluruh komputasi berjalan pada 100% baris dataset.
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Welcoming 3-Way Precision Onboarding Empty State */
        <div className="p-6 sm:p-8">
          <div
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="border border-dashed border-[#C9C9C4] hover:border-[#0F766E] bg-[#F5F5F3]/60 hover:bg-[#F0FDFA]/40 transition-colors p-8 text-center cursor-pointer"
          >
            <FileSpreadsheet className="w-8 h-8 text-[#0F766E] mx-auto mb-3" strokeWidth={1.5} />
            <p className="font-display font-semibold text-base text-[#111214]">
              Tarik &amp; lepaskan berkas <span className="font-mono-num">.csv</span> /{' '}
              <span className="font-mono-num">.xlsx</span> di sini, atau klik untuk memilih berkas
            </p>
            <p className="text-xs text-[#52525B] max-w-lg mx-auto mt-1.5 leading-relaxed">
              Seluruh pemrosesan dilakukan 100% di memori lokal browser. Anda juga dapat menempel langsung dari Excel/Google Sheets atau memuat dataset sampel psikologi (N = 60).
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleLoadSample();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#111214] text-white hover:bg-[#0F766E] transition-colors cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" strokeWidth={1.75} />
                Coba Dataset Sampel (N = 60)
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPasteMode(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-white text-[#111214] border border-[#D4D4D8] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.75} />
                Tempel dari Spreadsheet
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
