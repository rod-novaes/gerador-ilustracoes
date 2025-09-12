import React from 'react';
import { LoadingSpinner, ErrorIcon, DownloadIcon } from './Icons';

interface IllustrationCardProps {
  isLoading: boolean;
  imageUrl: string | null;
  error: string | null;
  prompt: string;
}

const IllustrationCard: React.FC<IllustrationCardProps> = ({ isLoading, imageUrl, error, prompt }) => {
  const handleDownload = () => {
    if (!imageUrl) return;

    const link = document.createElement('a');
    link.href = imageUrl;
    // Sanitize prompt for filename
    const fileName = prompt.trim().replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'ilustracao_ia';
    link.download = `${fileName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  return (
    <div className="aspect-square w-full bg-gray-800 border border-gray-700 rounded-2xl flex flex-col items-center justify-center p-4 relative overflow-hidden group">
      {isLoading && (
        <div className="absolute inset-0 bg-gray-900/80 flex flex-col items-center justify-center z-10">
          <LoadingSpinner />
          <p className="mt-4 text-gray-300">Gerando ilustração...</p>
        </div>
      )}
      {error && !isLoading && (
        <div className="absolute inset-0 bg-red-900/50 flex flex-col items-center justify-center text-center p-4 z-10">
          <ErrorIcon />
          <p className="mt-2 text-red-200 font-semibold">Falha na Geração</p>
          <p className="text-xs text-red-300 mt-1">{error}</p>
        </div>
      )}
      {imageUrl && !isLoading && (
         <>
            <button
              onClick={handleDownload}
              className="absolute top-3 right-3 z-20 p-2 bg-black/50 rounded-full text-white hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 opacity-0 group-hover:opacity-100 transition-all duration-300"
              aria-label="Baixar ilustração"
            >
              <DownloadIcon />
            </button>
            <img src={imageUrl} alt={prompt} className="w-full h-full object-cover rounded-lg" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                <p className="text-white text-sm">{prompt}</p>
            </div>
        </>
      )}
      {!imageUrl && !isLoading && !error && (
        <div className="text-center text-gray-500">
          <p>Aguardando para gerar...</p>
        </div>
      )}
    </div>
  );
};

export default IllustrationCard;
