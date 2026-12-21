# OS-agnostic bootstrap phases. Platform-specific work lives in
# macos/setup.zsh | omarchy/setup.zsh | debian/setup.zsh.

# Packages every platform wants.
_stow_portable() {
  # Real dirs keep stow from folding them into the repo (a folded dir would
  # capture app-written state: herdr logs/sockets, git's own writes, known_hosts).
  mkdir -p ~/.config/git ~/.config/herdr ~/.local/bin ~/.ssh

  # starship's Tokyo Night config uses Nerd Font private-use glyphs (U+F126 and
  # friends) that a phone terminal renders as boxes. Debian keeps stock starship;
  # drop the `[[ "$OS_DIR" == debian ]] ||` guard to stow the themed config there.
  [[ "$OS_DIR" == debian ]] || _stow starship
  _stow git inputrc herdr
}

# Desktop packages: terminals, editors, TUI apps, window managers. Stowed by
# macos/omarchy `_os_stow_packages`; headless platforms skip them.
_stow_gui() {
  mkdir -p ~/.config/ghostty ~/.config/cliamp ~/.config/herdr-app ~/.config/zed

  _stow cliamp ghostty nvim tmux zed television herdr-app
}

_link_zshrc() {
  [[ -L ~/.zshrc && "$(readlink -f ~/.zshrc 2>/dev/null)" == "$DOTS_DIR"/* ]] && return 0

  echo "${BGREEN}Updating .zshrc...${NC}"

  if ! grep -q '# Load .dotfiles zsh configs' ~/.zshrc; then
    echo '
# Load .dotfiles zsh configs
for config in ~/.dotfiles/zsh/*.zsh; do
  source "$config"
done
' >> ~/.zshrc
    echo "${GREEN}Added .dotfile extensions to ~/.zshrc ${NC}"
  else
    echo "${YELLOW}.dotfile extensions already in ~/.zshrc ${NC}"
  fi

  if ! grep -q 'eval "$(starship init zsh)"' ~/.zshrc; then
    echo '
# Load starship
eval "$(starship init zsh)"
' >> ~/.zshrc
    echo "${GREEN}Added starship prompt to ~/.zshrc ${NC}"
  else
    echo "${YELLOW}Starship prompt already in ~/.zshrc ${NC}"
  fi

  if ! grep -q 'eval "$(zoxide init zsh)"' ~/.zshrc; then
    echo '
# Load zoxide
eval "$(zoxide init zsh)"
' >> ~/.zshrc
    echo "${GREEN}Added zoxide to ~/.zshrc ${NC}"
  else
    echo "${YELLOW}zoxide already in ~/.zshrc ${NC}"
  fi
}

_setup_agents() {
  echo "${YELLOW}Installing codegraph CLI + wiring opencode...${NC}"
  if ! _have codegraph; then
    curl -fsSL https://raw.githubusercontent.com/colbymchenry/codegraph/main/install.sh | sh
  fi
  codegraph install --target=opencode --location=global --yes

  echo "${YELLOW}Linking global agent rules...${NC}"
  mkdir -p ~/.claude ~/.config/opencode ~/.gemini
  ln -sf "$DOTS_DIR/global-agent-rules.md" ~/.claude/CLAUDE.md
  ln -sf "$DOTS_DIR/global-agent-rules.md" ~/.config/opencode/AGENTS.md
  ln -sf "$DOTS_DIR/global-agent-rules.md" ~/.gemini/AGENTS.md
  ln -sf "$DOTS_DIR/global-agent-rules.md" ~/.gemini/GEMINI.md

  _install_skills

  # herdr owns its opencode integration files (agent-state plugin + tui session);
  # stowing them would freeze herdr-managed versions in the repo. Provision them
  # first so fresh machines get the current integration without tracking herdr's
  # glue, then clear the config files it rewrote so the stowed versions win.
  # Leave opencode.json alone: it is generated machine-local config from the
  # private MCP loader, not a herdr/codegraph rewrite.
  if _have herdr; then
    herdr integration install opencode >/dev/null
  fi

  # Debian: the same two writers own these files at runtime (herdr rewrites
  # tui.jsonc, the quota plugin writes the provider block into opencode.jsonc),
  # so stowing would route their writes into this public repo. Leave them alone.
  [[ "$OS_DIR" == debian ]] && return 0

  rm -f ~/.config/opencode/opencode.jsonc ~/.config/opencode/tui.jsonc
  _stow opencode
}

_install_skills() {
  echo "${YELLOW}Installing skills from jlai403/skills...${NC}"
  # The installer needs npx; our lazy nvm wrapper only fires interactively.
  [ -n "${NVM_SH:-}" ] && [ -s "$NVM_SH" ] && ! _have npx && \. "$NVM_SH"
  # Process substitution, not a pipe: under `| bash` a cold npx cache prompt
  # reads script bytes off stdin and the install dies halfway.
  bash <(curl -fsSL https://jlai.ca/skills)
}

_setup_ssh() {
  local append="$DOTS_DIR/$OS_DIR/ssh/config.append"
  if [[ ! -f "$append" ]]; then
    echo "${YELLOW}No $OS_DIR/ssh/config.append; leaving ~/.ssh/config alone${NC}"
    return 0
  fi
  local appends="$(cat "$append")"
  mkdir -p ~/.ssh

  # Only add Includes if not already present
  if ! grep -q "${appends}" ~/.ssh/config 2>/dev/null; then
    if [ -f ~/.ssh/config ]; then
      local backup="$HOME/.ssh/config.bak_$(date '+%Y%m%d')"
      cp ~/.ssh/config "$backup"
      echo "created backup of ~/.ssh/config -> ${backup}"
    fi

    local tmpfile="$(mktemp)"
    echo "${appends}" > "$tmpfile"
    [ -f ~/.ssh/config ] && cat ~/.ssh/config >> "$tmpfile"
    mv "$tmpfile" ~/.ssh/config
    echo "${GREEN}Added SSH Includes to ~/.ssh/config${NC}"
  else
    echo "${YELLOW}SSH Includes already present in ~/.ssh/config ${NC}"
  fi
}

_setup_private() {
  [ -d "$PRIVATE_DOTS_DIR" ] || return 0

  echo "Symlinking private dotfiles ssh"
  ( cd "$PRIVATE_DOTS_DIR" && stow -v ssh && echo "${GREEN}Symlink updated: ssh (private)${NC}" )

  if [ -f "$PRIVATE_DOTS_DIR/main.zsh" ]; then
    echo "${YELLOW}Running private dotfiles setup...${NC}"
    source "$PRIVATE_DOTS_DIR/main.zsh"
  fi
}
