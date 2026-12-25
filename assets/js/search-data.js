// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
// Entries with a `lang` are shown only on pages in that language.
const entries = [{
    id: "nav-home",
    title: "Home",
    lang: "en",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },
  {
    id: "nav-accueil",
    title: "Accueil",
    lang: "fr",
    section: "Navigation",
    handler: () => {
      window.location.href = "/fr/";
    },
  },{id: "nav-publications",
          title: "Publications",
          lang: "fr",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/fr/publications/";
          },
        },{id: "nav-publications",
          title: "Publications",
          lang: "en",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/publications/";
          },
        },{id: "nav-activités",
          title: "Activités",
          lang: "fr",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/fr/activites/";
          },
        },{id: "nav-activities",
          title: "Activities",
          lang: "en",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/activities/";
          },
        },{id: "nav-enseignement",
          title: "Enseignement",
          lang: "fr",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/fr/enseignement/";
          },
        },{id: "nav-teaching",
          title: "Teaching",
          lang: "en",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/teaching/";
          },
        },{id: "nav-cv",
          title: "CV",
          lang: "fr",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/fr/cv/";
          },
        },{id: "nav-cv",
          title: "CV",
          lang: "en",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%74%72%61%6D.%6E%67%6F.%31%38@%67%6D%61%69%6C.%63%6F%6D", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=2Dsno8wAAAAJ", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];

// Keep the entries of the page's language and translate the shared ones.
const pageLang = document.documentElement.lang;
const labels = pageLang === "fr" ? {"sections":{"Navigation":"Navigation","Socials":"Profils","Theme":"Thème"},"light-theme":{"title":"Passer au thème clair","description":"Afficher le site avec le thème clair"},"dark-theme":{"title":"Passer au thème sombre","description":"Afficher le site avec le thème sombre"},"system-theme":{"title":"Utiliser le thème du système","description":"Afficher le site avec le thème du système"},"social-email":{"title":"Courriel"},"footer":{"select":"sélectionner","navigate":"naviguer","close":"fermer"}} : null;
ninja.data = entries
  .filter((entry) => !entry.lang || entry.lang === pageLang)
  .map((entry) => (labels ? Object.assign(entry, labels[entry.id], { section: labels.sections[entry.section] || entry.section }) : entry));
