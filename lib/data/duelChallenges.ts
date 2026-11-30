export interface DuelCommandItem {
  id: string;
  command: string;
  description: string;
  category: string;
}

export const DUEL_COMMAND_POOL: DuelCommandItem[] = [
  {
    id: 'pwd',
    command: 'pwd',
    description: 'Afficher le chemin absolu du répertoire courant',
    category: 'Navigation',
  },
  {
    id: 'ls-la',
    command: 'ls -la',
    description: 'Lister tous les fichiers (y compris cachés) avec droits et inodes',
    category: 'Navigation',
  },
  {
    id: 'mkdir-p',
    command: 'mkdir -p projet/src',
    description: 'Créer l’arborescence projet/src en une seule commande',
    category: 'Arborescence',
  },
  {
    id: 'chmod-755',
    command: 'chmod 755 script.sh',
    description: 'Attribuer rwx au propriétaire et r-x au groupe et aux autres',
    category: 'Permissions',
  },
  {
    id: 'chmod-gu',
    command: 'chmod g=u notes.txt',
    description: 'Copier les permissions du propriétaire vers le groupe',
    category: 'Permissions',
  },
  {
    id: 'head-10',
    command: 'head -n 10 ~/Desktop/tuto.txt',
    description: 'Afficher les 10 premières lignes de ~/Desktop/tuto.txt',
    category: 'Filtres texte',
  },
  {
    id: 'tail-5',
    command: 'tail -n 5 /etc/passwd',
    description: 'Afficher les 5 dernières lignes du fichier /etc/passwd',
    category: 'Utilisateurs',
  },
  {
    id: 'grep-n',
    command: 'grep -n Dakar ~/carnet-adresse',
    description: 'Rechercher Dakar avec numéros de ligne dans ~/carnet-adresse',
    category: 'Recherche',
  },
  {
    id: 'find-dev',
    command: 'find /dev -type c | wc -l',
    description: 'Compter les périphériques caractère dans /dev',
    category: 'Recherche',
  },
  {
    id: 'tar-cvf',
    command: 'tar -cvf save.tar ~/globbing',
    description: 'Créer l’archive save.tar à partir du dossier ~/globbing',
    category: 'Archivage',
  },
  {
    id: 'usermod-ag',
    command: 'usermod -aG group1 user2',
    description: 'Ajouter user2 au groupe secondaire group1',
    category: 'Admin Root',
  },
  {
    id: 'groupadd',
    command: 'groupadd equipe_dev',
    description: 'Créer un nouveau groupe nommé equipe_dev',
    category: 'Admin Root',
  },
  {
    id: 'wc-l',
    command: 'wc -l /etc/passwd',
    description: 'Compter le nombre total de lignes de /etc/passwd',
    category: 'Filtres texte',
  },
  {
    id: 'ln-s',
    command: 'ln -s rapport.txt lien_sym',
    description: 'Créer un lien symbolique lien_sym pointant vers rapport.txt',
    category: 'Liens & Inodes',
  },
  {
    id: 'ps-aux',
    command: 'ps aux',
    description: 'Lister tous les processus actifs du système',
    category: 'Processus',
  },
  {
    id: 'sort-r',
    command: 'sort -r ~/carnet-adresse',
    description: 'Trier ~/carnet-adresse par ordre alphabétique inverse',
    category: 'Filtres texte',
  },
  {
    id: 'umask-027',
    command: 'umask 027',
    description: 'Définir le masque par défaut à 027',
    category: 'Permissions',
  },
  {
    id: 'stat-test',
    command: 'stat ~/test.txt',
    description: 'Afficher l’inode, la taille et les droits octaux de ~/test.txt',
    category: 'Liens & Inodes',
  },
  {
    id: 'cp-r',
    command: 'cp -r rep1 rep2',
    description: 'Copier récursivement le dossier rep1 dans rep2',
    category: 'Arborescence',
  },
  {
    id: 'cut-passwd',
    command: 'cut -d: -f1,7 /etc/passwd',
    description: 'Extraire les colonnes login et shell de /etc/passwd',
    category: 'Filtres texte',
  },
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickDuelCommands(seed: number, count = 5): DuelCommandItem[] {
  const rng = mulberry32(seed);
  const pool = [...DUEL_COMMAND_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function normalizeDuelInput(val: string): string {
  return val.trim().replace(/\s+/g, ' ');
}
