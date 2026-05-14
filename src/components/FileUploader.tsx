import React, { useRef } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface FileUploaderProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ files, onFilesChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).filter(f => f.type === 'application/pdf');
      onFilesChange([...files, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = [...files];
    newFiles.splice(index, 1);
    onFilesChange(newFiles);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const newFiles = Array.from(e.dataTransfer.files).filter(f => f.type === 'application/pdf');
      onFilesChange([...files, ...newFiles]);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={onDragOver}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "border-2 border-dashed border-slate-300 rounded-xl p-8 transition-all cursor-pointer",
          "hover:border-indigo-400 hover:bg-indigo-50/50 group flex flex-col items-center justify-center gap-3",
          files.length > 0 ? "py-6" : "py-12"
        )}
      >
        <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
          <Upload size={24} />
        </div>
        <div className="text-center">
          <p className="text-slate-700 font-medium font-sans">
            Натисніть або перетягніть PDF-підручники
          </p>
          <p className="text-slate-500 text-sm mt-1">
            Завантажте підручники, щоб я міг ними користуватися
          </p>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf"
          multiple
          className="hidden"
        />
      </div>

      {files.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {files.map((file, index) => (
            <div
              key={index}
              className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg group animate-in fade-in slide-in-from-bottom-2"
            >
              <div className="text-indigo-600">
                <FileText size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(index);
                }}
                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-red-500 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
