import type { I18nLocale } from "../types/locale";
import type english from "./en-us.json";

type WishlistErrors = {
  [
    Key in keyof typeof english.errors as Key extends `wishlist${string}`
      ? Key
      : never
  ]: string;
};

type WishlistCatalog = {
  wishlist: typeof english.wishlist;
  actions: Pick<typeof english.actions, "cancel">;
  errors: WishlistErrors;
};

const catalogs = {
  FR: {
    wishlist: {
      add: "Ajouter {{product}} à la liste de souhaits",
      remove: "Retirer {{product}} de la liste de souhaits",
      title: "Liste de souhaits",
      myWishlist: "Ma liste de souhaits",
      pageDescription: "Retrouvez tous vos produits préférés au même endroit.",
      signInNotice:
        "Connectez-vous pour retrouver votre liste de souhaits sur tous vos appareils.",
      logIn: "Se connecter",
      emptyTitle: "Votre liste de souhaits est vide",
      emptyDescription: "Appuyez sur le cœur d’un produit pour l’enregistrer.",
      savedEmpty: "Vous n’avez aucun produit de côté",
      savedEmptyDescription:
        "Mettez un article de votre panier de côté pour le retrouver ici.",
      newList: "Nouvelle liste",
      renameTitle: "Renommer",
      deleteTitle: "Supprimer cette liste",
      deletePrompt:
        "Voulez-vous supprimer cette liste et tous les articles qu’elle contient ?",
      confirmDelete: "Oui, supprimer",
      addList: "Ajouter",
      saveList: "Enregistrer",
      select: "Sélectionner",
      selectMultiple: "Sélectionner plusieurs articles",
      selectAll: "Tout sélectionner",
      selectLoadedItems: "Sélectionner les articles chargés",
      selectItem: "Sélectionner {{product}}",
      moveTo: "Déplacer vers",
      moveShort: "Déplacer",
      deleteSelected: "Supprimer",
      loadMore: "Afficher plus",
      open: "Ouvrir la liste de souhaits ({{count}} produits enregistrés)",
      openOne: "Ouvrir la liste de souhaits ({{count}} produit enregistré)",
      lists: "Listes de souhaits",
      listOptions: "Options de la liste",
      itemCount: "{{count}} articles",
      itemCountOne: "{{count}} article",
      layout: "Affichage de la liste de souhaits",
      grid: "Grille",
      list: "Liste",
      addShort: "Ajouter à la liste de souhaits",
      inWishlist: "Dans la liste de souhaits",
      removeShort: "Retirer de la liste de souhaits",
      suggestions: "Vous aimerez peut-être",
      continueShopping: "Continuer mes achats",
      saveForLater: "Mettre de côté",
      viewSavedItems: "Voir les articles mis de côté",
      visitWishlist: "Voir la page de la liste de souhaits",
      visitWishlistDrawer: "Voir la liste de souhaits",
      addAllToBag: "Tout ajouter au panier",
      addToBag: "Ajouter au panier",
      dialogClose: "Fermer la liste de souhaits",
      dialogLoading: "Chargement…",
      savedForLater: "Mis de côté",
      moveToCart: "Remettre dans le panier",
      cartLineUnsupported:
        "Les options de cet article empêchent de le mettre de côté.",
      moveVariantConflict:
        "Cette variante figure déjà sous une autre entrée dans la liste de destination. Votre article reste enregistré.",
      cartItemAlreadySaved:
        "Cette variante est déjà mise de côté. L’article est toujours dans votre panier.",
      cartChangedDuringSave:
        "Votre panier a changé avant la mise de côté. Vérifiez la quantité et réessayez.",
      cartTransferIncomplete:
        "Le transfert n’a pas pu être terminé. Vérifiez votre panier et vos articles mis de côté avant de réessayer.",
      productCount: "Enregistré {{count}} fois",
      savedToast: "Ajouté à la liste de souhaits",
      removedToast: "Retiré de la liste de souhaits",
      name: "Nom de la liste",
      empty: "Aucun produit enregistré dans cette liste.",
      create: "Créer une liste",
      rename: "Renommer la liste",
      delete: "Supprimer la liste",
      share: "Créer un lien de partage",
      shareTitle: "Partager",
      createShareLink: "Créer un lien de partage",
      showShare: "Afficher le lien de partage",
      revoke: "Désactiver le lien de partage",
      shareLink: "Ouvrir le lien de partage",
      shareLinkReady: "Le lien de partage est prêt.",
      shareTryAgain:
        "Le lien de partage est prêt. Sélectionnez de nouveau une option de partage pour l’ouvrir.",
      shareEmail: "E-mail",
      inviteLink: "Ouvrir le lien d’invitation",
      invite: "Créer une invitation",
      join: "Rejoindre une liste de souhaits",
      accept: "Accepter l’invitation",
      leave: "Quitter la liste",
      shared: "Liste de souhaits partagée",
      signIn: "Se connecter",
      removeItem: "Retirer l’article",
      move: "Déplacer l’article",
      destination: "Liste de destination",
      next: "Afficher plus",
      viewProduct: "Voir le produit",
      loginRequired:
        "Connectez-vous pour utiliser cette fonctionnalité de la liste de souhaits.",
      featureDisabled:
        "Cette fonctionnalité de la liste de souhaits est désactivée.",
      forbidden: "Cette action n’est pas autorisée sur la liste de souhaits.",
      rateLimited: "Trop de demandes. Réessayez dans un instant.",
      notFound: "Cette liste de souhaits ou ce lien est indisponible.",
      setupRequired:
        "La liste de souhaits doit être activée dans les champs méta client Shopify.",
    },
    actions: { cancel: "Annuler" },
    errors: {
      wishlistUnavailable:
        "La liste de souhaits est temporairement indisponible.",
      wishlistConflict:
        "La liste de souhaits a été modifiée dans une autre session. Réessayez.",
      wishlistInvalidRequest: "Demande liée à la liste de souhaits non valide.",
      wishlistLimit:
        "Votre liste de souhaits est pleine. Retirez un produit avant d’en ajouter un autre.",
      wishlistUpdate:
        "Impossible de mettre à jour la liste de souhaits. Réessayez.",
    },
  },
  ES: {
    wishlist: {
      add: "Añadir {{product}} a la lista de deseos",
      remove: "Quitar {{product}} de la lista de deseos",
      title: "Lista de deseos",
      myWishlist: "Mi lista de deseos",
      pageDescription: "Guarda tus productos favoritos en un solo lugar.",
      signInNotice:
        "Inicia sesión para acceder a tu lista de deseos desde todos tus dispositivos.",
      logIn: "Iniciar sesión",
      emptyTitle: "Tu lista de deseos está vacía",
      emptyDescription: "Toca el corazón de un producto para guardarlo.",
      savedEmpty: "No tienes productos guardados para más tarde",
      savedEmptyDescription:
        "Guarda un artículo de tu carrito para encontrarlo aquí más tarde.",
      newList: "Nueva lista",
      renameTitle: "Cambiar nombre",
      deleteTitle: "Eliminar esta lista",
      deletePrompt:
        "¿Quieres eliminar esta lista y todos los artículos que contiene?",
      confirmDelete: "Sí, eliminar",
      addList: "Añadir",
      saveList: "Guardar",
      select: "Seleccionar",
      selectMultiple: "Seleccionar varios artículos",
      selectAll: "Seleccionar todo",
      selectLoadedItems: "Seleccionar los artículos cargados",
      selectItem: "Seleccionar {{product}}",
      moveTo: "Mover a",
      moveShort: "Mover",
      deleteSelected: "Eliminar",
      loadMore: "Ver más",
      open: "Abrir la lista de deseos ({{count}} productos guardados)",
      openOne: "Abrir la lista de deseos ({{count}} producto guardado)",
      lists: "Listas de deseos",
      listOptions: "Opciones de la lista",
      itemCount: "{{count}} artículos",
      itemCountOne: "{{count}} artículo",
      layout: "Vista de la lista de deseos",
      grid: "Cuadrícula",
      list: "Lista",
      addShort: "Añadir a la lista de deseos",
      inWishlist: "En la lista de deseos",
      removeShort: "Quitar de la lista de deseos",
      suggestions: "También te puede interesar",
      continueShopping: "Seguir comprando",
      saveForLater: "Guardar para más tarde",
      viewSavedItems: "Ver artículos guardados para más tarde",
      visitWishlist: "Ver la página de la lista de deseos",
      visitWishlistDrawer: "Ver la lista de deseos",
      addAllToBag: "Añadir todo al carrito",
      addToBag: "Añadir al carrito",
      dialogClose: "Cerrar la lista de deseos",
      dialogLoading: "Cargando…",
      savedForLater: "Guardados para más tarde",
      moveToCart: "Mover al carrito",
      cartLineUnsupported:
        "Las opciones de este artículo impiden guardarlo para más tarde.",
      moveVariantConflict:
        "Esta variante ya está en la lista de destino con otra entrada. Tu artículo sigue guardado.",
      cartItemAlreadySaved:
        "Esta variante ya está guardada para más tarde. El artículo sigue en tu carrito.",
      cartChangedDuringSave:
        "Tu carrito cambió antes de que se guardara el artículo. Revisa la cantidad y vuelve a intentarlo.",
      cartTransferIncomplete:
        "No se ha podido completar el traslado. Revisa tu carrito y tus artículos guardados antes de volver a intentarlo.",
      productCount: "Guardado {{count}} veces",
      savedToast: "Añadido a la lista de deseos",
      removedToast: "Quitado de la lista de deseos",
      name: "Nombre de la lista",
      empty: "No hay productos guardados en esta lista.",
      create: "Crear lista",
      rename: "Cambiar el nombre de la lista",
      delete: "Eliminar lista",
      share: "Crear enlace para compartir",
      shareTitle: "Compartir",
      createShareLink: "Crear enlace para compartir",
      showShare: "Mostrar enlace para compartir",
      revoke: "Desactivar enlace para compartir",
      shareLink: "Abrir enlace para compartir",
      shareLinkReady: "El enlace para compartir está listo.",
      shareTryAgain:
        "El enlace para compartir está listo. Vuelve a elegir una opción para abrirlo.",
      shareEmail: "Correo electrónico",
      inviteLink: "Abrir enlace de invitación",
      invite: "Crear invitación",
      join: "Unirse a una lista de deseos",
      accept: "Aceptar invitación",
      leave: "Salir de la lista",
      shared: "Lista de deseos compartida",
      signIn: "Iniciar sesión",
      removeItem: "Quitar artículo",
      move: "Mover artículo",
      destination: "Lista de destino",
      next: "Ver más",
      viewProduct: "Ver producto",
      loginRequired:
        "Inicia sesión para usar esta función de la lista de deseos.",
      featureDisabled: "Esta función de la lista de deseos está desactivada.",
      forbidden:
        "No tienes permiso para realizar esta acción en la lista de deseos.",
      rateLimited: "Demasiadas solicitudes. Vuelve a intentarlo en breve.",
      notFound: "Esta lista de deseos o este enlace no está disponible.",
      setupRequired:
        "La lista de deseos debe estar habilitada en los metacampos de cliente de Shopify.",
    },
    actions: { cancel: "Cancelar" },
    errors: {
      wishlistUnavailable:
        "La lista de deseos no está disponible temporalmente.",
      wishlistConflict:
        "La lista de deseos ha cambiado en otra sesión. Vuelve a intentarlo.",
      wishlistInvalidRequest:
        "La solicitud de la lista de deseos no es válida.",
      wishlistLimit:
        "Tu lista de deseos está llena. Quita un producto antes de añadir otro.",
      wishlistUpdate:
        "No se ha podido actualizar la lista de deseos. Vuelve a intentarlo.",
    },
  },
} satisfies Record<"FR" | "ES", WishlistCatalog>;

export function localizeWishlist(
  staticContent: Record<string, unknown> | undefined,
  language: I18nLocale["language"],
) {
  if (language !== "FR" && language !== "ES") {
    return staticContent;
  }
  const content = { ...staticContent };
  for (const [section, translations] of Object.entries(catalogs[language])) {
    const existing = content[section];
    content[section] = {
      ...(existing && typeof existing === "object" ? existing : {}),
      ...translations,
    };
  }
  return content;
}
