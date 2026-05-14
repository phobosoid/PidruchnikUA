/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { QueryForm } from './components/QueryForm';
import { GraduationCap, Library, Info, ExternalLink, CheckCircle2 } from 'lucide-react';

interface TextbookShort {
  id: string;
  grade: string;
  subject: string;
  fileName: string;
}

export default function App() {
  const [textbooks, setTextbooks] = useState<TextbookShort[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchTextbooks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/textbooks");
      const data = await res.json();
      setTextbooks(data);
    } catch (err) {
      console.error("Failed to fetch textbooks", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTextbooks();
  }, []);

  return (
    <div className="min-h-screen bg-[#FDFCFB] selection:bg-indigo-100 selection:text-indigo-900 font-sans">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 py-4">
        <div className="container mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
              <GraduationCap size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-none">Адмін-панель Бота</h1>
              <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Керування контентом</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                Бот активний
             </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Upload */}
          <div className="lg:col-span-5 space-y-8">
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-slate-900">
                <Library size={20} className="text-indigo-600" />
                <h2 className="text-lg font-bold">Додати підручник</h2>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed">
                Тут ви додаєте PDF-файли, які учні побачать у боті. Оберіть клас та предмет, потім прикріпіть файл.
              </p>
              <QueryForm onSuccess={fetchTextbooks} isLoading={isLoading} />
            </section>

            <section className="bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100/50">
              <div className="flex gap-3">
                <Info size={18} className="text-indigo-600 shrink-0" />
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-indigo-900">Як це працює?</p>
                  <div className="text-xs text-indigo-800 leading-relaxed space-y-2">
                    <p>1. <b>Завантаження:</b> Ви завантажуєте PDF тут.</p>
                    <p>2. <b>Обробка:</b> Файл прив'язується до класу та предмета.</p>
                    <p>3. <b>Доступ:</b> Коли учень в Telegram обирає цей клас та предмет, ШІ починає "читати" ваш файл для відповідей.</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Library Status */}
          <div className="lg:col-span-7 space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900">
                  <Library size={20} className="text-indigo-600" />
                  <h2 className="text-lg font-bold">Бібліотека бота</h2>
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-1 rounded">
                  Активних: {textbooks.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {textbooks.length === 0 ? (
                  <div className="p-16 border-2 border-dashed border-slate-200 rounded-3xl text-center flex flex-col items-center justify-center gap-4">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                      <Library size={32} />
                    </div>
                    <p className="text-slate-500 font-medium max-w-[200px]">Підручники ще не додані. Завантажте перший файл.</p>
                  </div>
                ) : (
                  textbooks.map((t) => (
                    <div key={t.id} className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between group hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-500/5 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 border border-indigo-100">
                          <CheckCircle2 size={24} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{t.subject}</h4>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-tight">{t.grade} КЛАС • {t.fileName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-emerald-100 text-emerald-700 font-bold px-2 py-1 rounded uppercase">Доступний</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
            
            <section className="mt-12 bg-slate-900 rounded-[2.5rem] p-10 text-white overflow-hidden relative shadow-2xl shadow-indigo-500/20">
              <div className="relative z-10 space-y-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">Ваш Telegram Бот</h3>
                  <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
                    Учні бачитимуть лише ті предмети, які ви завантажили в цій панелі.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                  <a 
                    href="https://t.me/PidruchnikUA_bot" 
                    target="_blank" 
                    className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-8 py-4 rounded-2xl font-bold transition-all active:scale-95 shadow-xl shadow-indigo-600/30"
                  >
                    Перейти до бота
                    <ExternalLink size={20} />
                  </a>
                </div>
              </div>
              <div className="absolute -bottom-10 -right-10 opacity-5 blur-[2px] pointer-events-none rotate-12">
                 <GraduationCap size={300} />
              </div>
              <div className="absolute top-10 right-10 w-24 h-24 bg-indigo-500/20 rounded-full blur-3xl" />
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 py-12 bg-white mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">
            © 2026 Система керування контентом «Шкільний Помічник»
          </p>
        </div>
      </footer>
    </div>
  );
}
