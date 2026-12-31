import { useEffect, useState } from "react";

async function request(path, method = "GET", body) {
  const response = await fetch(path, {
    method,
    ...(body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error ?? "Could not reach the API. Check the backend.");
  }
  return data;
}


export default function App() {
  const [books, setBooks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Loading your task list...");

  useEffect(() => {
    let active = true;
    request("/api/books")
      .then((saved) => {
        if (!active) return;
        setBooks(saved);
        setReady(true);
        setNotice("Your task list is up to date.");
      })
      .catch(() => {
        if (active) setNotice("Start the backend, then reload this page.");
      });
    return () => { active = false; };
  }, []);

  async function toggleSubtask(book,subtask) { // Added to retrieve the id
  try {
    const updated = await request(`/api/books/${book._id}/subtasks/${subtask._id}`, "PATCH",
      {completed: !subtask.completed });
  
  setBooks(current => current.map(item => item._id === updated._id ? updated : item));
    } catch (error) {setNotice(error.message);}
  }

  function addSubtask() { // Function for adding the subtask
    if (!subtaskInput.trim()) return;

    setSubtasks(current => [...current, { text: subtaskInput.trim(), completed: false}]);
    setSubtaskInput("");
  }

  function removeSubtask(index) {
    setSubtasks(current => current.filter((_, i) => i !== index))
  }

  async function addBook(event) {
    event.preventDefault();
    if (!ready || busy) return;
    if (!title.trim() || !deadline) {
      setNotice("Enter a task and a deadline.");
      return;
    }
    setBusy(true);
    try {
      const book = await request("/api/books", "POST", { title, description, deadline, subtasks});
      setBooks((current) => [book, ...current]);
      setTitle("");
      setDescription("");
      setDeadline("");
      setSubtasks([]);
      setSubtaskInput("");
      setNotice("Task added.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleBook(book) {
    setBusy(true);
    try {
      const updated = await request(`/api/books/${book._id}`, "PATCH", {
        finished: !book.finished,
      });
      setBooks((current) =>
        current.map((item) => item._id === updated._id ? updated : item),
      );
      setNotice(updated.finished ? "Marked as finished." : "Moved to To Do.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteBook(id) {
    setBusy(true);
    try {
      await request(`/api/books/${id}`, "DELETE");
      setBooks((current) => current.filter((book) => book._id !== id));
      setNotice("Task removed.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  const finishedCount = books.filter((book) => book.finished).length;
  // Calculates the percentage
  const finishedPercentage = books.length === 0
    ? 0
    : Math.round((finishedCount/books.length) * 100);

  return (
    <main className="shell">
      <header className="hero">
        <p className="eyebrow">PERSONAL TASK PROGRESS TRACKER</p>
        <h1>Progress Tracker</h1>
        <p>Keep track of your tasks and what you've finished.</p>

        <div className="progress-container">
          <div className ="progress-info">
            <span>Total Task Progress: </span>
            <span>{finishedPercentage}%</span>
          </div>

        <div className="progress-bar">
          <div 
            className = "progress-fill"
            style={{ width: `${finishedPercentage}%`}}>
            </div>
        </div>

      <p>{finishedCount} out of {books.length} tasks completed</p>
        </div>
      </header>

      <section className="panel" aria-labelledby="add-heading">
        <h2 id="add-heading">Add a task</h2>
        <form onSubmit={addBook}>
          <label>Task Name
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task here..." maxLength={100} required />
          </label>
          <label>Deadline
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
              required />
          </label>
          <label>Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} 
              placeholder="Enter a description for your task..." maxLength={100} />
          </label>
          <div className = "objectives-field">
            <label id="objectives-gap">Objectives</label>

            <div className = "objectives-input">
              <input value = {subtaskInput} onChange = {(e) => setSubtaskInput(e.target.value)}
                placeholder = "Enter objective for task..." onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); addSubtask();}}}/>
              <button type = "button" onClick={addSubtask}>Add Objective</button>
            </div>

            <ul>
              {subtasks.map((item, index) => (
                <li key={index}>
                  <span>{item.text}</span>
                  <button type="button" onClick={() => removeSubtask(index)}>Remove</button>
                </li>
              ))}
            </ul>
          </div>
          <button className="primary" disabled={!ready || busy}>Add task</button>
        </form>
        <p className="notice" role="status">{notice}</p>
      </section>

      <section className="shelf" aria-labelledby="shelf-heading">
        <div className="shelf-heading">
          <h2 id="shelf-heading">Your tasks</h2>
          <p>{finishedCount} completed · {books.length} total</p>
        </div>
        {ready && books.length === 0 &&
          <p className="empty">Your list is empty. Add your first task above.</p>}
        <ul>
          {books.map((book) => {
            const totalObjectives = book.subtasks?.length || 0;
            const completedObjectives = book.subtasks?.filter(subtask => subtask.completed).length || 0;

            const objectivesPercentage = totalObjectives === 0 ? 0 :
              Math.round((completedObjectives / totalObjectives) * 100);
            
            return (
              <li key={book._id} className="book">
                <div className="details">
                  <span id="taskstatus-gap" className={book.finished ? "badge done" : "badge"}>
                    {book.finished ? "Task complete" : "To Do"}
                  </span>
                  <h3>{book.title}</h3>
                  <p>{book.description}</p>
                  <p id="deadline-gap"><b>Deadline:</b> {new Date(book.deadline).toLocaleDateString()}</p>

                {/* Adds information and bar regarding completed objectives */}
                  {totalObjectives > 0 &&(
                    <div className="objective-progress">
                      <div className="objective-info">
                        <span>Objective Progress</span>
                        <p id="objective-space"> · </p>
                        <span>{completedObjectives}/{totalObjectives} ({objectivesPercentage}% Done)</span>
                      </div>

                      <div className="objective-bar">
                        <div className="objective-fill" style={{ width: `${objectivesPercentage}%`}} />
                      </div>
                    </div>
                  )}
                
                  {/* subtasks/objectives for task */}
                  {book.subtasks?.length > 0 && (
                    <div className="objectives">
                      <h4 id="subtasks-text">Sub-tasks</h4>

                      {book.subtasks.map(subtask => (
                        <label id="subtasks-here" key={subtask._id}>
                          <input type="checkbox" checked={subtask.completed} onChange={() => toggleSubtask(book,subtask)} />
                          <span>{subtask.text}</span>
                        </label>
                      ))}
                    </div>
                  )}
              </div>

              <div className="actions">
                <button disabled={busy} onClick={() => toggleBook(book)}>
                  {book.finished ? "Mark to read" : "Mark finished"}
                </button>
                <button disabled={busy} aria-label={`Delete ${book.title}`}
                  onClick={() => deleteBook(book._id)}>Delete</button>
              </div>
            </li>
          );
        })}
        </ul>
      </section>
    </main>
  );
}
