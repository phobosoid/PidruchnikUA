import React, { useState } from 'react';
import { Search, GraduationCap, BookOpen, Hash, UploadCloud } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface QueryFormProps {
  onSuccess: () => void;
  isLoading: boolean;
}

const SUBJECTS = [
  'Алгебра', 'Геометрія', 'Математика', 'Біологія', 'Географія',
  'Інформатика', 'Всесвітня історія', 'Історія України', 'Фізика',
  'Хімія', 'Правознавство', 'Трудове навчання', 'Мистецтво',
  'Музика', 'Основи здоров\'я', 'Українська мова', 'Українська література',
  'Зарубіжна література', 'Російська мова', 'Англійська мова',
  'Німецька мова', 'Французька мова', 'Іспанська мова', 'Фізична культура',
];

const GRADES = Array.from({ length: 11 }, (_, i) => `${i + 1}`);

export const QueryForm: React.FC<QueryFormProps> = ({ onSuccess, isLoading: externalLoading }) => {
  const [formData, setFormData] = useState({
    grade: '9',
    subject: 'Геометрія',
  });
  const [file, setFile] = useState<File | null>(null);
  const [localLoading, setLocalLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return alert("Оберіть файл підручника!");

    setLocalLoading(true);
    const data = new FormData();
    data.append("file", file);
    data.append("grade", formData.grade);
    data.append("subject", formData.subject);

    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: data,
      });

      if (response.ok) {
        alert("Підручник успішно завантажено та він доступний у боті!");
        onSuccess();
        setFile(null);
      } else {
        alert("Помилка під час завантаження");
      }
    } catch (err) {
      console.error(err);
      alert("Помилка мережі");
    } finally {
      setLocalLoading(false);
    }
  };

  const isLoading = externalLoading || localLoading;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <GraduationCap size={120} />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <Hash size={16} className="text-indigo-500" />
            Клас підручника
          </label>
          <select
            value={formData.grade}
            onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-sans appearance-none cursor-pointer"
            required
            disabled={isLoading}
          >
            {GRADES.map(grade => (
              <option key={grade} value={grade}>{grade} клас</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <BookOpen size={16} className="text-indigo-500" />
            Предмет
          </label>
          <select
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-sans appearance-none cursor-pointer"
            required
            disabled={isLoading}
          >
            {SUBJECTS.map(subject => (
              <option key={subject} value={subject}>{subject}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <UploadCloud size={16} className="text-indigo-500" />
          Файл підручника (PDF)
        </label>
        <input
          type="file"
          accept=".pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm"
          required
          disabled={isLoading}
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={cn(
          "w-full py-3.5 px-6 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2",
          isLoading 
            ? "bg-slate-400 cursor-not-allowed" 
            : "bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] shadow-md hover:shadow-lg shadow-indigo-600/20"
        )}
      >
        {isLoading ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Завантаження в базу...
          </>
        ) : (
          <>
            <UploadCloud size={18} />
            Опублікувати для бота
          </>
        )}
      </button>
    </form>
  );
};
