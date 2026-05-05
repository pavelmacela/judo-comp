type Lang = 'es' | 'en' | 'fr';

const translations: Record<string, Record<Lang, string>> = {
  // Common
  'dashboard': { es: 'Panel', en: 'Dashboard', fr: 'Tableau de bord' },
  'competitions': { es: 'Competiciones', en: 'Competitions', fr: 'Compétitions' },
  'competitors': { es: 'Competidores', en: 'Competitors', fr: 'Combattants' },
  'categories': { es: 'Categorias', en: 'Categories', fr: 'Catégories' },
  'draw': { es: 'Sorteo', en: 'Draw', fr: 'Tirage' },
  'weighin': { es: 'Pesaje', en: 'Weigh-in', fr: 'Pesée' },
  'tatamis': { es: 'Tatamis', en: 'Tatamis', fr: 'Tatamis' },
  'results': { es: 'Resultados', en: 'Results', fr: 'Résultats' },
  'medals': { es: 'Medallas', en: 'Medals', fr: 'Médailles' },
  'club': { es: 'Club', en: 'Club', fr: 'Club' },
  'gold': { es: 'Oro', en: 'Gold', fr: 'Or' },
  'silver': { es: 'Plata', en: 'Silver', fr: 'Argent' },
  'bronze': { es: 'Bronce', en: 'Bronze', fr: 'Bronze' },
  // Scoreboard
  'ippon': { es: 'IPPON', en: 'IPPON', fr: 'IPPON' },
  'wazaari': { es: 'WAZA-ARI', en: 'WAZA-ARI', fr: 'WAZA-ARI' },
  'shido': { es: 'SHIDO', en: 'SHIDO', fr: 'SHIDO' },
  'osaekomi': { es: 'OSAEKOMI', en: 'OSAEKOMI', fr: 'OSAEKOMI' },
  'golden_score': { es: 'GOLDEN SCORE', en: 'GOLDEN SCORE', fr: 'GOLDEN SCORE' },
  'next': { es: 'Siguiente', en: 'Next', fr: 'Suivant' },
  // Actions
  'create': { es: 'Crear', en: 'Create', fr: 'Créer' },
  'edit': { es: 'Editar', en: 'Edit', fr: 'Modifier' },
  'delete': { es: 'Eliminar', en: 'Delete', fr: 'Supprimer' },
  'save': { es: 'Guardar', en: 'Save', fr: 'Enregistrer' },
  'cancel': { es: 'Cancelar', en: 'Cancel', fr: 'Annuler' },
  // Status
  'pending': { es: 'Pendiente', en: 'Pending', fr: 'En attente' },
  'in_progress': { es: 'En curso', en: 'In progress', fr: 'En cours' },
  'finished': { es: 'Finalizado', en: 'Finished', fr: 'Terminé' },
};

let currentLang = $state<Lang>('es');

export function setLang(lang: Lang) {
  currentLang = lang;
  if (typeof localStorage !== 'undefined') localStorage.setItem('judo-lang', lang);
}

export function getLang(): Lang {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem('judo-lang') as Lang;
    if (saved) return saved;
  }
  return 'es';
}

export function t(key: string): string {
  return translations[key]?.[currentLang] || key;
}

if (typeof window !== 'undefined') {
  currentLang = getLang();
}
