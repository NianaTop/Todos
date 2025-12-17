import React, { useState, useEffect, useContext } from "react";
import {
  TouchableOpacity,
  StyleSheet,
  View,
  TextInput,
  Text,
  FlatList,
  ActivityIndicator,
  Image
} from "react-native";
import { getTodos, createTodo, deleteTodo, updateTodo } from "../Api/todo";
import { UsernameContext, TokenContext } from "../Context/Context";
import TodoItem from "./TodoItem";
import ModalConfirmation from "./UI/ModalConfirmation";
import CustomAlert from "./UI/CustomAlert";


export default function TodoList(props) {
  const [username] = useContext(UsernameContext);
  const [token] = useContext(TokenContext);

  const [todos, setTodos] = useState([]);
  const [listeAafficher, setListeAafficher] = useState([]);
  const [newTodoText, setNewTodoText] = useState("");
  const [count, setCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 

  const [modalVisible, setModalVisible] = useState(false);
  const [todoToDelete, setTodoToDelete] = useState(null);
  
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const progress = todos.length === 0 ? 0 : todos.filter(t => t.done).length / todos.length;

  // Charger les données dès le montage du composant
  useEffect(() => {
    const fetchTodos = async () => {
      try {
        setIsLoading(true);
        const data = await getTodos(props.todoList.id, token);
        setTodos(data || []);
        setListeAafficher(data || []);
        setCount((data || []).filter((item) => item.done).length);
        setHasLoaded(true); // Marquer comme chargé
      } catch (err) {
        console.error("Erreur réseau :", err);
        setError("Impossible de charger les tâches");
        showAlert('Erreur', 'Impossible de charger les tâches');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTodos();
  }, [props.todoList.id, token]); // Retirer isOpen des dépendances

  useEffect(() => {
    setCount(todos.filter((item) => item.done).length);
  }, [todos]);

  const handleToggle = async (id, done) => {
    try {
      const updatedTodo = await updateTodo(id, done, token);
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? updatedTodo : todo
      );
      setTodos(updatedTodos);
      setListeAafficher(updatedTodos);
    } catch (err) {
      console.error("Erreur update todo :", err);
       showAlert('Erreur', 'Impossible de modifier la tâche');
    }
  };


  const showAlert = (title, message) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const confirmDeleteTodo = (todo) => {
    setTodoToDelete(todo);
    setModalVisible(true);
  };

  const handleConfirmDelete = async () => {
    if (!todoToDelete) return;

    try {
      await deleteTodo(todoToDelete.id, token);
      const newTodos = todos.filter((item) => item.id !== todoToDelete.id);
      setTodos(newTodos);
      setListeAafficher(newTodos);
        showAlert('Succès', 'Tâche supprimée avec succès');
    } catch (err) {
      console.error("Erreur suppression :", err);
    } finally {
      setModalVisible(false);
      setTodoToDelete(null);
    }
  };

  const handleModifyTodo = async (id, done) => {
    try {
      const updatedTodo = await updateTodo(id, done, token);
      const newTodos = todos.map((item) =>
        item.id === id ? updatedTodo : item
      );
      setTodos(newTodos);
      setListeAafficher(newTodos);
    } catch (err) {
      console.error("Erreur modification :", err);
    }
  };

  const addNewTodo = async () => {
    if (newTodoText.trim() === ""){
         showAlert('Attention', 'Veuillez saisir une tâche');
         return;
    } 
    try {
      const newTodo = await createTodo(newTodoText, props.todoList.id, token);
      const newList = [...todos, newTodo];
      setTodos(newList);
      setListeAafficher(newList);
      showAlert('Succès', 'Tâche ajoutée avec succès');
      setNewTodoText("");
    } catch (err) {
      console.error("Erreur ajout :", err);
    
    }
  };

  const filter = (val) => {
    if (val === "TOUT") setListeAafficher(todos);
    else if (val === "EN COURS")
      setListeAafficher(todos.filter((item) => !item.done));
    else if (val === "RESOLUS")
      setListeAafficher(todos.filter((item) => item.done));
  };

  const cocher = () => {
    const newList = todos.map((item) => ({ ...item, done: true }));
    setTodos(newList);
    setListeAafficher(newList);
  };
  
  const decocher = () => {
    const newList = todos.map((item) => ({ ...item, done: false }));
    setTodos(newList);
    setListeAafficher(newList);
  };

  const handleToggleOpen = () => {
    setIsOpen(!isOpen);
  };

  const handlePress = () => {
    props.navigation.navigate('TodoItems', { 
      listeId: props.todoList.id, 
      listeTitre: props.todoList.title || 'Liste sans nom'
    });
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={handleToggleOpen}
        style={styles.card}
      >
        <Text style={styles.cardTitle}>
          {props.todoList.title} ({count} terminées)
        </Text>
        <TouchableOpacity
          onPress={() => props.onDeleteList(props.todoList.id)}
        >
          <Image
                                  source={require('../assets/poubelle.png')}
                                  style={styles.icon}
                              />
</TouchableOpacity>

        <Text style={styles.cardSubtitle}>
          {todos.filter((t) => t.done).length} / {todos.length} terminées
        </Text>

        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
        </View>

        {!hasLoaded && (
          <ActivityIndicator size="small" color="#6B4C3B" style={styles.headerLoader} />
        )}
      </TouchableOpacity>

      {isOpen && (
        <>
          {isLoading ? (
            <View style={styles.todoSection}>
              <ActivityIndicator size="large" color="#6B4C3B" />
              <Text style={styles.loadingText}>Chargement des tâches...</Text>
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : (
            <>
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: "#A18977" }]}
                  onPress={() => filter("TOUT")}
                >
                  <Text style={styles.buttonText}>TOUT</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: "#C2B280" }]}
                  onPress={() => filter("EN COURS")}
                >
                  <Text style={styles.buttonText}>EN COURS</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: "#6B4C3B" }]}
                  onPress={() => filter("RESOLUS")}
                >
                  <Text style={styles.buttonText}>RESOLUS</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: "#6B4C3B" }]}
                  onPress={cocher}
                >
                  <Text style={styles.buttonText}>COCHER TOUT</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: "#A18977" }]}
                  onPress={decocher}
                >
                  <Text style={styles.buttonText}>DECOCHER TOUT</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={listeAafficher}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TodoItem
                    item={item}
                    onPressed={handleToggle}
                    deleteTodo={() => confirmDeleteTodo(item)}
                    ModifyTodo={handleModifyTodo}
                  />
                )}
              />

              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Nouvelle tâche..."
                  value={newTodoText}
                  onChangeText={setNewTodoText}
                  onSubmitEditing={addNewTodo}
                />
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: "#6B4C3B" }]}
                  onPress={addNewTodo}
                >
                  <Text style={styles.buttonText}>Ajouter</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </>
      )}

     <ModalConfirmation
  visible={modalVisible}
  onCancel={() => setModalVisible(false)}
  onConfirm={handleConfirmDelete}
  message="Voulez-vous vraiment supprimer cette tâche ?"
  confirmText="Supprimer"
  type="danger"
/>

  <CustomAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: "#f5f5f5" },
  card: {
    backgroundColor: "#FFF8F0",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  cardTitle: { fontSize: 20, fontWeight: "700", color: "#6B4C3B" },
  cardSubtitle: { fontSize: 14, color: "#A18977", marginTop: 4 },
  progressBarBackground: {
    height: 10,
    width: "100%",
    backgroundColor: "#DDD2C1",
    borderRadius: 5,
    marginTop: 8,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#6B4C3B",
  },
  todoSection: {
    marginVertical: 8,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  inputRow: { flexDirection: "row", marginTop: 12 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#DDD2C1",
    borderRadius: 12,
    padding: 14,
    marginRight: 8,
    backgroundColor: "#FFF8F0",
  },
  error: { color: "red", textAlign: "center" },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#6B4C3B",
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  headerLoader: {
    marginTop: 8,
  },
  icon: {
    position: 'absolute',
    right: 15, // À droite avec un espace de 15
    top: '50%', // Centré verticalement
    marginTop: -14, // Moitié de la hauteur pour centrer parfaitement
    width: 28,
    height: 28,
    tintColor: "#8B5E3C",
},
});