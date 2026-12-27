"use client";
import { Component, type ReactNode } from "react";
import type { Room } from "@/lib/room";
import type { Game } from "@/lib/games";
import Screen from "./Screen";

type Props = { room: Room; game: Game | null; children: ReactNode };

/** A game sent by someone else may be broken. Then only the game stops, not the whole room. */
export default class Guard extends Component<Props, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidUpdate(before: Props) {
    if (this.state.broken && before.game !== this.props.game) this.setState({ broken: false });
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <Screen title="This game hit a problem">
        <button className="btn" onClick={() => this.props.room.set("game", null)}>Choose another game</button>
      </Screen>
    );
  }
}
