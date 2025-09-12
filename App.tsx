import React, { useState, useCallback, useMemo } from 'react';
import type { Variation, OriginalImage, SourceImage } from './types';
import { generateIllustration, generateGroupPhoto } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import ImageUploader from './components/ImageUploader';
import IllustrationCard from './components/IllustrationCard';
import { PlusIcon, TrashIcon, SparklesIcon, PhotoIcon, UsersIcon } from './components/Icons';

type View = 'uploader' | 'editor';
type AppTab = 'illustrator' | 'groupPhoto';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('illustrator');

  // State for Illustrator
  const [imageProjects, setImageProjects] = useState<OriginalImage[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<Set<string>>(new Set());
  const [view, setView] = useState<View>('uploader');

  // State for Group Photo
  const [groupView, setGroupView] = useState<View>('uploader');
  const [sourceImages, setSourceImages] = useState<SourceImage[]>([]);
  const [groupVariations, setGroupVariations] = useState<Variation[]>([]);
  const [isGeneratingGroup, setIsGeneratingGroup] = useState<Set<string>>(new Set());

  const activeProject = useMemo(() => 
    imageProjects.find(p => p.id === activeProjectId), 
    [imageProjects, activeProjectId]
  );

  // --- Illustrator Handlers ---
  const handleGenerate = useCallback(async (variationId: string, prompt: string, imageBase64: string, imageType: string, projectId: string | null) => {
    if (!prompt || !projectId) return;

    setIsGenerating(prev => new Set(prev).add(variationId));
    setImageProjects(prevProjects => prevProjects.map(p => p.id === projectId ? { ...p, variations: p.variations.map(v => v.id === variationId ? { ...v, imageUrl: null, error: null } : v) } : p));

    try {
      const resultBase64 = await generateIllustration(imageBase64, imageType, prompt);
      setImageProjects(prevProjects => prevProjects.map(p => p.id === projectId ? { ...p, variations: p.variations.map(v => v.id === variationId ? { ...v, imageUrl: `data:image/png;base64,${resultBase64}` } : v) } : p));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.';
      setImageProjects(prevProjects => prevProjects.map(p => p.id === projectId ? { ...p, variations: p.variations.map(v => v.id === variationId ? { ...v, error: errorMessage } : v) } : p));
    } finally {
      setIsGenerating(prev => {
        const next = new Set(prev);
        next.delete(variationId);
        return next;
      });
    }
  }, []);

  const handleImageUpload = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      const newProjectId = crypto.randomUUID();
      const initialVariation: Variation = { id: crypto.randomUUID(), prompt: 'Uma bela ilustração artística da foto enviada.', imageUrl: null, error: null };
      const newProject: OriginalImage = { id: newProjectId, file, base64, variations: [initialVariation] };
      
      setImageProjects(prev => [...prev, newProject]);
      setActiveProjectId(newProjectId);
      setView('editor');

      handleGenerate(initialVariation.id, initialVariation.prompt, base64, file.type, newProjectId);
    } catch (error) {
      console.error('Error handling image upload:', error);
    }
  }, [handleGenerate]);

  const handleAddVariation = () => {
    if (!activeProjectId) return;
    const newVariation: Variation = { id: crypto.randomUUID(), prompt: '', imageUrl: null, error: null };
    setImageProjects(prev => prev.map(p => p.id === activeProjectId ? { ...p, variations: [...p.variations, newVariation] } : p));
  };
  
  const handleRemoveVariation = (variationId: string) => {
    if (!activeProjectId) return;
    setImageProjects(prev => prev.map(p => p.id === activeProjectId ? { ...p, variations: p.variations.filter(v => v.id !== variationId) } : p));
  };
  
  const handlePromptChange = (variationId: string, prompt: string) => {
    if (!activeProjectId) return;
    setImageProjects(prev => prev.map(p => p.id === activeProjectId ? { ...p, variations: p.variations.map(v => v.id === variationId ? { ...v, prompt } : v) } : p));
  };

  const handleDeleteProject = (projectId: string) => {
    const remainingProjects = imageProjects.filter(p => p.id !== projectId);
    setImageProjects(remainingProjects);
    if (activeProjectId === projectId) {
      if (remainingProjects.length > 0) {
        setActiveProjectId(remainingProjects[0].id);
      } else {
        setActiveProjectId(null);
        setView('uploader');
      }
    }
  };

  // --- Group Photo Handlers ---
  const handleGroupImagesUpload = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    try {
      const base64Promises = files.map(file => fileToBase64(file).then(base64 => ({ id: crypto.randomUUID(), file, base64 })));
      const uploadedImages = await Promise.all(base64Promises);
      
      setSourceImages(uploadedImages);
      const initialVariation: Variation = { id: crypto.randomUUID(), prompt: 'Todas as pessoas em um retrato de estúdio, fundo neutro.', imageUrl: null, error: null };
      setGroupVariations([initialVariation]);
      setGroupView('editor');

      handleGenerateGroupPhoto(initialVariation.id, initialVariation.prompt, uploadedImages);
    } catch (error) {
       console.error('Error handling group image upload:', error);
    }
  }, []);

  const handleGenerateGroupPhoto = useCallback(async (variationId: string, prompt: string, images: SourceImage[]) => {
    if (!prompt || images.length === 0) return;
    
    setIsGeneratingGroup(prev => new Set(prev).add(variationId));
    setGroupVariations(prev => prev.map(v => v.id === variationId ? { ...v, imageUrl: null, error: null } : v));

    try {
      const imageParts = images.map(img => ({ base64: img.base64, mimeType: img.file.type }));
      const resultBase64 = await generateGroupPhoto(imageParts, prompt);
      setGroupVariations(prev => prev.map(v => v.id === variationId ? { ...v, imageUrl: `data:image/png;base64,${resultBase64}` } : v));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.';
      setGroupVariations(prev => prev.map(v => v.id === variationId ? { ...v, error: errorMessage } : v));
    } finally {
      setIsGeneratingGroup(prev => {
        const next = new Set(prev);
        next.delete(variationId);
        return next;
      });
    }
  }, []);

  const handleAddGroupVariation = () => {
    const newVariation: Variation = { id: crypto.randomUUID(), prompt: '', imageUrl: null, error: null };
    setGroupVariations(prev => [...prev, newVariation]);
  };
  
  const handleRemoveGroupVariation = (variationId: string) => {
    setGroupVariations(prev => prev.filter(v => v.id !== variationId));
  };

  const handleGroupPromptChange = (variationId: string, prompt: string) => {
    setGroupVariations(prev => prev.map(v => v.id === variationId ? { ...v, prompt } : v));
  };
  
  const handleStartOverGroup = () => {
      setGroupView('uploader');
      setSourceImages([]);
      setGroupVariations([]);
  };

  // --- Render ---
  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <main className="container mx-auto px-4 py-8 md:py-12">
        <header className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
            Gerador de Ilustrações e Fotos IA
          </h1>
          <p className="mt-4 text-lg text-gray-400 max-w-3xl mx-auto">
            Transforme suas fotos em arte ou combine várias imagens para criar a foto de grupo perfeita. Sua criatividade é o único limite.
          </p>
        </header>

        <div className="flex justify-center mb-8 border-b border-gray-700">
          <button onClick={() => setActiveTab('illustrator')} className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${activeTab === 'illustrator' ? 'text-purple-400 border-b-2 border-purple-400' : 'text-gray-400 hover:text-white'}`}>
            <PhotoIcon /> Ilustrador Individual
          </button>
          <button onClick={() => setActiveTab('groupPhoto')} className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${activeTab === 'groupPhoto' ? 'text-purple-400 border-b-2 border-purple-400' : 'text-gray-400 hover:text-white'}`}>
            <UsersIcon /> Foto em Grupo
          </button>
        </div>

        {activeTab === 'illustrator' && (
          <>
            {view === 'uploader' && <ImageUploader onUpload={handleImageUpload} title={imageProjects.length > 0 ? "Adicionar outra foto ao projeto" : "Arraste e solte sua foto aqui"} />}
            {view === 'editor' && activeProject && (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
                <div className="md:col-span-1 space-y-6 bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                  <div>
                    <h2 className="text-xl font-semibold text-white mb-4">Seus Projetos</h2>
                    <div className="flex items-center gap-3 overflow-x-auto pb-2 -mx-1 px-1">
                      {imageProjects.map(project => (
                        <div key={project.id} className="relative flex-shrink-0 group">
                          <button onClick={() => setActiveProjectId(project.id)} className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 ${activeProjectId === project.id ? 'border-purple-500' : 'border-transparent hover:border-gray-500'}`}>
                            <img src={`data:${project.file.type};base64,${project.base64}`} alt={`Projeto`} className="w-full h-full object-cover" />
                          </button>
                          <button onClick={() => handleDeleteProject(project.id)} className="absolute -top-2 -right-2 w-6 h-6 flex items-center justify-center bg-gray-700 rounded-full text-gray-300 hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100" aria-label="Deletar projeto">
                            <TrashIcon />
                          </button>
                        </div>
                      ))}
                      <button onClick={() => setView('uploader')} className="flex-shrink-0 w-20 h-20 bg-gray-700/50 border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center text-gray-400 hover:border-purple-500 hover:text-purple-400 transition-colors" aria-label="Adicionar nova foto">
                        <PlusIcon />
                      </button>
                    </div>
                  </div>
                  <hr className="border-gray-700"/>
                  <h2 className="text-2xl font-semibold text-white -mb-2">Variações</h2>
                  <div className="space-y-4">
                     {activeProject.variations.map((v) => (
                        <div key={v.id} className="group relative">
                           <textarea placeholder="Ex: 'estilo cartoon', 'feliz', 'em marte'" value={v.prompt} onChange={(e) => handlePromptChange(v.id, e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors resize-none" rows={2} />
                           <div className="flex items-center justify-end mt-2 space-x-2">
                               {activeProject.variations.length > 1 && (<button onClick={() => handleRemoveVariation(v.id)} className="p-2 text-gray-400 hover:text-red-400 transition-colors" aria-label="Remover variação"><TrashIcon /></button>)}
                               <button onClick={() => handleGenerate(v.id, v.prompt, activeProject.base64, activeProject.file.type, activeProject.id)} disabled={isGenerating.has(v.id) || !v.prompt} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition-all duration-300">
                                  <SparklesIcon /><span>{isGenerating.has(v.id) ? "Gerando..." : "Gerar"}</span>
                               </button>
                           </div>
                        </div>
                     ))}
                  </div>
                  <button onClick={handleAddVariation} className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-600 hover:border-purple-500 hover:text-purple-400 text-gray-400 font-semibold py-3 px-4 rounded-lg transition-all duration-300">
                    <PlusIcon /> Adicionar Variação
                  </button>
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {activeProject.variations.map(v => <IllustrationCard key={v.id} isLoading={isGenerating.has(v.id)} imageUrl={v.imageUrl} error={v.error} prompt={v.prompt} />)}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'groupPhoto' && (
           <>
            {groupView === 'uploader' && <ImageUploader onUpload={handleGroupImagesUpload} multiple title="Arraste e solte as fotos do grupo aqui" />}
            {groupView === 'editor' && (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
                <div className="md:col-span-1 space-y-6 bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                  <div>
                    <h2 className="text-xl font-semibold text-white mb-4">Fotos Originais</h2>
                    <div className="flex items-center gap-3 overflow-x-auto pb-2 -mx-1 px-1">
                      {sourceImages.map(img => (
                        <div key={img.id} className="relative flex-shrink-0">
                          <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-transparent">
                            <img src={`data:${img.file.type};base64,${img.base64}`} alt="Foto original" className="w-full h-full object-cover" />
                          </div>
                        </div>
                      ))}
                    </div>
                     <button onClick={handleStartOverGroup} className="w-full mt-4 text-sm text-center text-gray-400 hover:text-purple-400 transition-colors">Começar de novo com outras fotos</button>
                  </div>
                  <hr className="border-gray-700"/>
                  <h2 className="text-2xl font-semibold text-white -mb-2">Variações do Grupo</h2>
                  <div className="space-y-4">
                     {groupVariations.map((v) => (
                        <div key={v.id} className="group relative">
                           <textarea placeholder="Ex: 'todos em um parque', 'estilo ficção científica'" value={v.prompt} onChange={(e) => handleGroupPromptChange(v.id, e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors resize-none" rows={2} />
                           <div className="flex items-center justify-end mt-2 space-x-2">
                               {groupVariations.length > 1 && (<button onClick={() => handleRemoveGroupVariation(v.id)} className="p-2 text-gray-400 hover:text-red-400 transition-colors" aria-label="Remover variação"><TrashIcon /></button>)}
                               <button onClick={() => handleGenerateGroupPhoto(v.id, v.prompt, sourceImages)} disabled={isGeneratingGroup.has(v.id) || !v.prompt} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition-all duration-300">
                                  <SparklesIcon /><span>{isGeneratingGroup.has(v.id) ? "Gerando..." : "Gerar"}</span>
                               </button>
                           </div>
                        </div>
                     ))}
                  </div>
                  <button onClick={handleAddGroupVariation} className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-600 hover:border-purple-500 hover:text-purple-400 text-gray-400 font-semibold py-3 px-4 rounded-lg transition-all duration-300">
                    <PlusIcon /> Adicionar Variação
                  </button>
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {groupVariations.map(v => <IllustrationCard key={v.id} isLoading={isGeneratingGroup.has(v.id)} imageUrl={v.imageUrl} error={v.error} prompt={v.prompt} />)}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;