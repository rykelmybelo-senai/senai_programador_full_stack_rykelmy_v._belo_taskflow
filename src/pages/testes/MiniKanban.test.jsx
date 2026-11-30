import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MiniKanban from "../MiniKanban";
import { AuthProvider } from "../../contexts/AuthContext";
import api from "../../api";

// Troca o api.js inteiro por um de mentira

vi.mock("../../api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },

  mensagensDeErro: vi.fn(() => ["erro"]),
}));

const respostas = {
  "/prioridades": [
    { id: 1, descricao: "Alto" },
    { id: 2, descricao: "Médio" },
  ],

  "/tarefas": [
    {
      id: 1,
      texto: "Modelar o banco",
      coluna: "afazer",
      prioridade: "Alto",
    },

    {
      id: 2,
      texto: "Criar a API",
      coluna: "andamento",
      prioridade: "Médio",
    },
  ],

  "/usuarios": [{ id: 1, nome: "Ana Lima" }],
  "/projetos": [{ id: 10, nome: "TaskFlow" }],
};

function desenharMiniKanban() {
  render(
    <AuthProvider>
      <MiniKanban />
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();

  api.get.mockImplementation((url) =>
    Promise.resolve({ data: respostas[url] }),
  );
});

describe("MiniKanban", () => {
  test("mostra Carregando enquanto a API não responde", () => {
    desenharMiniKanban();

    expect(screen.getByTestId("loading-dots")).toBeInTheDocument();
  });
});

test("depois da resposta, as tarefas aparecem", async () => {
  desenharMiniKanban();

  expect(await screen.findByText("Modelar o banco")).toBeInTheDocument();
  expect(screen.getByText("Criar a API")).toBeInTheDocument();
  expect(screen.queryByTestId("loading-dots")).not.toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/tarefas");
});

test("se a API falha, mostra a mensagem de erro", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  api.get.mockRejectedValue(new Error("Network Error"));

  desenharMiniKanban();

  expect(await screen.findByText("erro")).toBeInTheDocument();
});

test("criar: o + abre o modal e a tarefa aparece", async () => {
  const user = userEvent.setup();
  const novaTarefa = {
    id: 3,
    texto: "Testar o Kanban",
    coluna: "afazer",
    prioridade: "Médio",
  };

  api.post.mockResolvedValue({ data: novaTarefa });

  desenharMiniKanban();

  await user.click(await screen.findByTitle("Nova tarefa em A Fazer"));

  api.get.mockImplementation((url) => {
    if (url === "/tarefas") {
      return Promise.resolve({ data: [...respostas["/tarefas"], novaTarefa] });
    }
    return Promise.resolve({ data: respostas[url] });
  });

  await user.type(screen.getByLabelText("Tarefa"), "Testar o Kanban");
  await user.click(screen.getByRole("button", { name: "Salvar" }));

  expect(api.post).toHaveBeenCalledWith(
    "/tarefas",
    expect.objectContaining({
      texto: "Testar o Kanban",
      coluna: "afazer",
    }),
  );

  expect(await screen.findByText("Testar o Kanban")).toBeInTheDocument();
});
