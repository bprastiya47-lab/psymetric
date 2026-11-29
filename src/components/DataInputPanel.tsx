import { useRef, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  Upload,
  ClipboardPaste,
  Database,
  Table2,
  AlertCircle,
  CheckCircle2,
  Trash2,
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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

    // Reset input so re-uploading the same file triggers onChange
    e.target.value = '';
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
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    setPasteMode(false);
    onDatasetLoaded(generatePsychologySampleDataset());
  };

  return (
    <section className="bg-white border border-[#E2E8F0]">
      {/* Header strip */}
      <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#475569]">
            01 · Sumber Data Empiris
          </p>
          <h2 className="font-serif-display text-2xl text-[#0F172A] mt-0.5">
            Panel Input &amp; Inspeksi Dataset
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-white text-[#0F172A] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
            Unggah CSV / XLSX
          </button>

          <button
            type="button"
            onClick={() => setPasteMode((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
              pasteMode
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E]'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.5} />
            Tempel dari Excel / Sheets
          </button>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#0F766E] text-white border border-[#0F766E] hover:bg-[#115E59] transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" strokeWidth={1.5} />
            Muat Dataset Sampel Psikologi
          </button>

          {dataset && (
            <button
              type="button"
              onClick={onClearDataset}
              title="Hapus dataset aktif"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#475569] border border-[#E2E8F0] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {errorMsg && (
        <div className="px-6 py-3 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center gap-2.5 text-xs text-[#DC2626]">
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Paste Grid Mode */}
      {pasteMode && (
        <div className="p-6 border-b border-[#E2E8F0] bg-[#F8F9FA]">
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="excel-paste-area"
              className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]"
            >
              Tempel Grid Spreadsheet (Tab-Separated atau CSV dengan Baris Header)
            </label>
            <span className="font-mono-num text-[11px] text-[#475569]">
              Ctrl+C dari Excel / Google Sheets → Ctrl+V di bawah
            </span>
          </div>
          <textarea
            id="excel-paste-area"
            rows={6}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Responden_ID\tSkor_Stres\tDurasi_Tidur\tQ1\tQ2\tQ3\nR01\t32\t6.5\t4\t4\t3\nR02\t25\t7.5\t3\t2\t3'}
            className="w-full p-3 font-mono-num text-xs bg-white border border-[#CBD5E1] focus:outline-none focus:border-[#0F766E] text-[#0F172A]"
          />
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setPasteMode(false);
                setPasteText('');
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-[#475569] border border-[#CBD5E1] bg-white hover:text-[#0F172A] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleParsePaste}
              className="px-4 py-1.5 text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#115E59] cursor-pointer"
            >
              Proses Data Tabel
            </button>
          </div>
        </div>
      )}

      {/* Dataset Status & Preview */}
      {dataset ? (
        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E]" strokeWidth={1.5} />
              <span className="text-sm font-semibold text-[#0F172A]">{dataset.name}</span>
            </div>
            <div className="flex flex-wrap items-center gap-6 font-mono-num text-xs text-[#475569]">
              <span>
                Observasi (N): <strong className="text-[#0F172A]">{dataset.rows.length}</strong>
              </span>
              <span>
                Total Variabel: <strong className="text-[#0F172A]">{dataset.columns.length}</strong>
              </span>
              <span>
                Variabel Numerik:{' '}
                <strong className="text-[#0F766E]">{dataset.numericColumns.length}</strong>
              </span>
            </div>
          </div>

          {/* Compact Data Preview Table (first 6 rows) */}
          <div className="overflow-x-auto border border-[#E2E8F0]">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#E2E8F0]">
                  <th className="px-3 py-2 text-left font-mono-num text-[11px] font-medium text-[#64748B] w-10">
                    #
                  </th>
                  {dataset.columns.map((col) => {
                    const isNum = dataset.numericColumns.includes(col);
                    return (
                      <th
                        key={col}
                        className={`px-3 py-2 font-semibold text-[#0F172A] whitespace-nowrap ${
                          isNum ? 'text-right' : 'text-left'
                        }`}
                      >
                        <span>{col}</span>
                        <span
                          className={`ml-1.5 font-mono-num text-[10px] font-normal px-1 py-0.5 border ${
                            isNum
                              ? 'text-[#0F766E] border-[#0F766E]/30 bg-[#F0FDFA]'
                              : 'text-[#64748B] border-[#E2E8F0] bg-white'
                          }`}
                        >
                          {isNum ? 'NUM' : 'TXT'}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {dataset.rows.slice(0, 6).map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8F9FA]">
                    <td className="px-3 py-1.5 font-mono-num text-[#94A3B8]">{idx + 1}</td>
                    {dataset.columns.map((col) => {
                      const isNum = dataset.numericColumns.includes(col);
                      const val = row[col];
                      return (
                        <td
                          key={col}
                          className={`px-3 py-1.5 whitespace-nowrap ${
                            isNum ? 'text-right font-mono-num text-[#0F172A]' : 'text-left text-[#334155]'
                          }`}
                        >
                          {val !== null && val !== undefined && String(val) !== '' ? String(val) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {dataset.rows.length > 6 && (
            <p className="mt-2 font-mono-num text-[11px] text-[#64748B]">
              Menampilkan 6 baris pertama dari total {dataset.rows.length} baris observasi. Seluruh komputasi berjalan pada keseluruhan dataset.
            </p>
          )}
        </div>
      ) : (
        <div className="px-6 py-10 text-center">
          <Table2 className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" strokeWidth={1.5} />
          <p className="text-sm font-medium text-[#0F172A] mb-1">
            Belum ada dataset yang dimuat ke ruang kerja
          </p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Unggah berkas <span className="font-mono-num">.csv</span> /{' '}
            <span className="font-mono-num">.xlsx</span>, tempel langsung dari Excel/Google Sheets, atau gunakan dataset sampel psikologi (N = 60) untuk mencoba seluruh modul analisis.
          </p>
        </div>
      )}
    </section>
  );
}
