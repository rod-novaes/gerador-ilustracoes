import React, { useCallback, useState } from 'react';
import { UploadIcon } from './Icons';

interface ImageUploaderProps {
  onUpload: (files: File[]) => void;
  title?: string;
  multiple?: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onUpload, title = "Arraste e solte sua foto aqui", multiple = false }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (files: FileList | null) => {
    if (files && files.length > 0) {
      const validFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
      if (validFiles.length > 0) {
        onUpload(validFiles);
      } else {
        alert('Por favor, selecione um ou mais arquivos de imagem válidos.');
      }
    }
  };

  const onDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
  }, [onUpload]);

  return (
    <div className="max-w-2xl mx-auto">
      <div
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        className={`flex justify-center items-center w-full p-8 border-4 border-dashed rounded-2xl transition-colors duration-300 ${
          isDragging ? 'border-purple-500 bg-gray-800' : 'border-gray-700 bg-gray-800/50'
        }`}
      >
        <div className="text-center">
            <div className="mx-auto h-20 w-20 text-gray-500">
                <UploadIcon />
            </div>
          <h3 className="mt-4 text-xl font-semibold text-white">{title}</h3>
          <p className="mt-2 text-gray-400">ou</p>
          <label
            htmlFor="file-upload"
            className="relative cursor-pointer mt-4 inline-block bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg transition-all"
          >
            <span>Selecione {multiple ? 'arquivos' : 'um arquivo'}</span>
            <input
              id="file-upload"
              name="file-upload"
              type="file"
              className="sr-only"
              accept="image/*"
              multiple={multiple}
              onChange={(e) => handleFileChange(e.target.files)}
            />
          </label>
           <p className="text-xs text-gray-500 mt-4">PNG, JPG, GIF até 10MB</p>
        </div>
      </div>
    </div>
  );
};

export default ImageUploader;