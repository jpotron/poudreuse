// Application Android « Poudreuse » : affiche le jeu publié sur GitHub Pages en plein écran.
// Le jeu se met à jour tout seul : pas besoin de refaire l'APK quand il change.
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import { WebView } from 'react-native-webview';

const URL_JEU = 'https://jpotron.github.io/poudreuse/';
const DEPART = URL_JEU + '?mobile=1'; // commandes tactiles, même si le téléphone a un stylet
const FOND = '#0c1c30';

// Touche retour : en jeu → pause ; en pause → on reprend ; fin de partie → menu ; menu → on quitte l'application.
const RETOUR = `(function(){var e=window.__jeu?window.__jeu.etat():'menu';
  if(e==='jeu'||e==='pause')dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'}));
  else if(e==='fin')document.getElementById('finMenu').click();
  else window.ReactNativeWebView.postMessage('quitter');})();true;`;

export default function App() {
  const web = useRef(null);
  const [erreur, setErreur] = useState(false);
  const [cle, setCle] = useState(0);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (erreur) return false;
      web.current?.injectJavaScript(RETOUR);
      return true;
    });
    return () => sub.remove();
  }, [erreur]);

  const surMessage = useCallback((e) => {
    if (e.nativeEvent.data === 'quitter') BackHandler.exitApp();
  }, []);

  // Liens extérieurs éventuels : ouverts dans le navigateur, pas dans l'application.
  const autoriser = useCallback((req) => {
    if (req.url.startsWith(URL_JEU) || req.url.startsWith('about:') || req.url.startsWith('blob:') || req.url.startsWith('data:')) return true;
    Linking.openURL(req.url).catch(() => {});
    return false;
  }, []);

  return (
    <View style={styles.fond}>
      <StatusBar hidden />
      <NavigationBar hidden />
      {erreur ? (
        <View style={styles.centre}>
          <Text style={styles.titre}>Poudreuse</Text>
          <Text style={styles.texte}>Le premier lancement a besoin d'Internet (environ 2 Mo).{'\n'}Ensuite, le jeu fonctionne aussi hors ligne.</Text>
          <Pressable style={styles.bouton} onPress={() => { setErreur(false); setCle((k) => k + 1); }}>
            <Text style={styles.boutonTexte}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <WebView
          key={cle}
          ref={web}
          source={{ uri: DEPART }}
          style={styles.fond}
          containerStyle={styles.fond}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          allowsFullscreenVideo
          setSupportMultipleWindows={false}
          overScrollMode="never"
          bounces={false}
          onMessage={surMessage}
          onShouldStartLoadWithRequest={autoriser}
          onError={() => setErreur(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: FOND },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  titre: { color: '#ffffff', fontSize: 34, fontWeight: 'bold', marginBottom: 16 },
  texte: { color: '#dbe8f6', fontSize: 16, textAlign: 'center', lineHeight: 24, marginBottom: 24 },
  bouton: { backgroundColor: '#ff5226', borderRadius: 4, paddingHorizontal: 28, paddingVertical: 12 },
  boutonTexte: { color: '#ffffff', fontSize: 18, fontWeight: 'bold' },
});
