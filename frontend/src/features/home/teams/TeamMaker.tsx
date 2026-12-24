"use client";

import { Copy, Shuffle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { gsap } from "@/lib/gsap";
import { prefersLessMotion } from "@/lib/motion";
import { Board } from "./Board";
import { findSpotInOtherHalf, getTeam, huddle, lineUp, maxPlayers, type Place } from "./places";

// Until the visitor writes names, ten numbered players show how the board works.
const examples = Array.from({ length: 10 }, (_, index) => `Player ${index + 1}`);

function getNames(text: string): string[] {
  const names = text
    .split("\n")
    .map((name) => name.trim())
    .filter(Boolean);
  return names.length > 0 ? names : examples;
}

// Friends write down who is coming, mix two fair teams, and send them to their group chat. Nothing leaves the browser.
export function TeamMaker() {
  const id = useId();
  const mixing = useRef<gsap.core.Timeline>(null);
  const [text, setText] = useState("");
  const [places, setPlaces] = useState(() => lineUp(examples.length));
  const [isRunning, setIsRunning] = useState(false);

  const names = getNames(text);
  const players = names.slice(0, maxPlayers).map((name, index) => ({ name, ...places[index] }));

  const write = (next: string) => {
    const count = Math.min(getNames(next).length, maxPlayers);
    setText(next);
    // Correcting a name moves nobody. One more or one less makes everyone line up again.
    if (count === places.length && !isRunning) return;
    mixing.current?.kill();
    setIsRunning(false);
    setPlaces(lineUp(count));
  };

  const mix = () => {
    const count = places.length;
    const takePlaces = () => setPlaces(gsap.utils.shuffle(lineUp(count)));
    if (prefersLessMotion()) return takePlaces();

    mixing.current?.kill();
    setIsRunning(true);
    mixing.current = gsap
      .timeline()
      .call(() => setPlaces(huddle(count, 0)), undefined, 0.01)
      .call(() => setPlaces(huddle(count, 0.3)), undefined, 0.55)
      .call(() => setPlaces(huddle(count, 0.6)), undefined, 0.9)
      .call(takePlaces, undefined, 1.25)
      .call(() => setIsRunning(false), undefined, 1.85);
  };

  const move = (index: number, place: Place) =>
    setPlaces(places.map((current, other) => (other === index ? place : current)));

  const copy = async () => {
    const list = (team: "red" | "blue") =>
      players
        .filter((player) => getTeam(player) === team)
        .map((player) => player.name)
        .join(", ");
    try {
      await navigator.clipboard.writeText(`Red: ${list("red")}\nBlue: ${list("blue")}`);
      toast.success("Teams copied. Paste them into your group chat.");
    } catch {
      toast.error("Your browser did not allow copying.");
    }
  };

  return (
    <section
      data-teams
      className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-8 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[1fr_2fr]"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl sm:text-4xl">Make two teams</h2>
          <p className="text-lg text-pretty text-muted-foreground">
            Write down who is coming, mix, and send the teams to your group chat.
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor={`${id}names`}>Who is playing?</FieldLabel>
          <Textarea
            id={`${id}names`}
            aria-describedby={`${id}limit`}
            value={text}
            onChange={(event) => write(event.target.value)}
            placeholder={"Rafi\nTanvir\nNadia"}
            autoComplete="off"
            spellCheck={false}
            className="min-h-32"
          />
          <FieldDescription id={`${id}limit`} role="status">
            {names.length > maxPlayers
              ? `Only the first ${maxPlayers} names fit on the board.`
              : `One name on each line, up to ${maxPlayers}.`}
          </FieldDescription>
        </Field>
      </div>
      <div className="flex flex-col gap-4">
        <Board
          players={players}
          isRunning={isRunning}
          onMove={move}
          onSwitch={(index) => move(index, findSpotInOtherHalf(places, index))}
          aria-describedby={`${id}hint`}
        />
        {/* The buttons stay next to the board, so that a phone shows the players run after a press. */}
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={mix} disabled={players.length < 2} className="max-sm:flex-1 max-sm:px-3">
            <Shuffle aria-hidden="true" />
            Mix the teams
          </Button>
          <Button variant="outline" size="lg" onClick={copy} className="max-sm:flex-1 max-sm:px-3">
            <Copy aria-hidden="true" />
            Copy the teams
          </Button>
          <p id={`${id}hint`} className="min-w-64 flex-1 text-sm text-pretty text-muted-foreground sm:pl-3">
            Drag a player anywhere, or press one to switch teams. The arrow keys work too.
          </p>
        </div>
      </div>
    </section>
  );
}
