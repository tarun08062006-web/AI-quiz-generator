import React, { useState } from 'react'
import axios from 'axios'

function Option({ text, onClick, disabled, selected, correct, showResult }) {
  const base = 'w-full text-left px-4 py-2 rounded-md border transition';
  let extra = 'border-gray-200 bg-white hover:bg-gray-50';
  if (showResult) {
    if (correct) extra = 'border-green-300 bg-green-50';
    else if (selected) extra = 'border-red-300 bg-red-50';
  } else if (selected) {
    extra = 'border-blue-300 bg-blue-50';
  }
  return (
    <button disabled={disabled} onClick={onClick} className={`${base} ${extra}`}>
      {text}
    </button>
  );
}

export default function App() {
  const [topic, setTopic] = useState('Photosynthesis')
  const [level, setLevel] = useState('Beginner')
  const [loading, setLoading] = useState(false)
  const [lesson, setLesson] = useState('')
  const [quiz, setQuiz] = useState([])

  const generate = async () => {
    setLoading(true)
    setLesson('')
    setQuiz([])
    try {
      const resp = await axios.post('http://localhost:4000/generate', { topic, level })
      setLesson(resp.data.lesson || '')
      const q = (resp.data.quiz || []).map((item, idx) => ({
        ...item,
        userAnswer: null,
        showResult: false,
        id: idx
      }))
      setQuiz(q)
    } catch (err) {
      console.error(err)
      alert('Error generating content. Make sure the server is running.')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswer = (qid, option) => {
    setQuiz(prev => prev.map(q => {
      if (q.id !== qid) return q
      const correct = q.answer === option
      return { ...q, userAnswer: option, showResult: true, correct }
    }))
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold">AI Edu — Lesson & Quiz</h1>
          <p className="text-sm text-gray-600">Enter a topic and level, then Generate.</p>
        </header>

        <section className="bg-white p-4 rounded-xl shadow-sm mb-6">
          <div className="flex gap-3">
            <input value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Enter topic" className="flex-1 px-4 py-2 border rounded-md" />
            <select value={level} onChange={e=>setLevel(e.target.value)} className="px-3 py-2 border rounded-md">
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
            <button onClick={generate} className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700">{loading ? 'Generating...' : 'Generate'}</button>
          </div>
          <div className="mt-3 text-sm text-gray-500">Try: Photosynthesis (Beginner)</div>
        </section>

        {lesson && (
          <section className="bg-white p-6 rounded-xl shadow-sm mb-6">
            <h2 className="text-xl font-semibold mb-3">Lesson</h2>
            <p className="text-gray-800 leading-relaxed whitespace-pre-line">{lesson}</p>
          </section>
        )}

        {quiz.length > 0 && (
          <section className="bg-white p-6 rounded-xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Quiz</h2>
              <button onClick={generate} className="text-indigo-600 hover:underline">Regenerate</button>
            </div>

            <div className="space-y-6">
              {quiz.map(q => (
                <div key={q.id} className="p-4 border rounded-lg">
                  <div className="mb-3 font-medium">{q.id + 1}. {q.question}</div>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, i) => (
                      <Option
                        key={i}
                        text={opt}
                        disabled={q.showResult}
                        selected={q.userAnswer === opt}
                        correct={q.answer === opt}
                        showResult={q.showResult}
                        onClick={() => handleAnswer(q.id, opt)}
                      />
                    ))}

                  </div>
                  {q.showResult && (
                    <div className="mt-3 text-sm">
                      {q.correct ? <span className="text-green-600">Correct ✅</span> : <span className="text-red-600">Wrong ❌</span>}
                      {!q.correct && <div className="mt-1 text-gray-700">{q.explanation}</div>}
                      {q.correct && <div className="mt-1 text-gray-700">{q.explanation}</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
