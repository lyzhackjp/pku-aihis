import {opening,initial} from './opening';
import { Component, h, Prop, Element, State } from "@stencil/core";

@Component({
  tag: "deck-slide",
  styleUrl: "deck-slide.css",
  shadow: false,
})
export class DeckSlide {
  @Element() el: HTMLElement;

  @Prop() slideId: string = "";
  @Prop() layout:
    | "hero"
    | "split"
    | "grid"
    | "pipeline"
    | "interactive"
    | "normal" = "normal";
  @Prop() theme: "light" | "dark" | "accent" = "light";
  @Prop() headerTitle: string = "";
  @Prop() transition:string = "";
  @Prop() kicker: string = "";
  @Prop() notes: string = "";
  @Prop() duration: number = 2; // suggested minutes
  @State() choice=initial;
  render(){
    if(this.slideId==='D30')return <slot/>;
    return opening(this.slideId,this.headerTitle,this.choice,delta=>this.choice={...this.choice,...delta},this.el);
  }
}
