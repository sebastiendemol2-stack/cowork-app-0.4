import { useEffect, useState } from 'react';
import { Box, Typography, Button, CircularProgress, List, ListItemButton, ListItemText } from '@mui/material';
import { FolderOpen } from '@mui/icons-material';

const App = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDir, setSelectedDir] = useState('C:\\');
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);

  const fetchFiles = async () => {
    setLoading(true);
    setError(null);
    setScanResult(null);

    try {
      if (!selectedDir) {
        setFiles([]);
        return;
      }
      const res = await window.electron.invoke('get-files', selectedDir);
      setFiles(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error(err);
      setError(err?.message || 'Erreur lors de la récupération des fichiers.');
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [selectedDir]);

  const analyzeFile = async (file) => {
    setLoading(true);
    setError(null);

    try {
      const path = `${selectedDir}\\${file}`;
      const detections = await window.electron.invoke('scan-file', path);
      setScanResult(detections);
    } catch (err) {
      console.error(err);
      setError(err?.message || 'Erreur lors de l’analyse du fichier.');
      setScanResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className="min-h-screen bg-gray-900 text-gray-100 p-8">
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4">Cowork?IA – Gestion des fichiers</Typography>
        <Button
          variant="contained"
          startIcon={<FolderOpen />}
          onClick={async () => {
            const result = await window.electron.invoke('open-directory-dialog');
            if (!result.canceled && result.filePaths?.length) {
              setSelectedDir(result.filePaths[0]);
            }
          }}
        >
          Choisir un dossier
        </Button>
      </Box>

      {loading && <CircularProgress size={40} className="mx-auto mb-4" />}

      <Typography variant="subtitle1" mb={2}>
        Dossier sélectionné: {selectedDir || 'Aucun dossier sélectionné'}
      </Typography>
      {error && (
        <Typography color="error" mb={2}>
          {error}
        </Typography>
      )}

      <List>
        {files.length > 0 ? (
          files.map((f, i) => (
            <ListItemButton key={i} onClick={() => analyzeFile(f)}>
              <ListItemText primary={f} />
            </ListItemButton>
          ))
        ) : (
          <Typography variant="body2" color="text.secondary">
            Aucun fichier disponible dans ce dossier.
          </Typography>
        )}
      </List>

      {scanResult && (
        <Box mt={4} p={3} sx={{ bgcolor: 'grey.900', borderRadius: 2 }}>
          <Typography variant="h6" mb={1}>
            Résultat de l’analyse
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
            {scanResult}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default App;
