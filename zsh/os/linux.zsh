# Linux shell layer. Sourced by the shared zsh modules (aliases/exports/sources)
# when present. `uname -s` is Linux for every distro, so this file dispatches:
# Arch/Omarchy continues below, anything else (Debian) gets its own layer.
if ! grep -qE '^ID="?(arch|omarchy)"?' /etc/os-release 2>/dev/null; then
  source "$HOME/.dotfiles/zsh/os/debian.zsh"
  return
fi

# Arch (Omarchy). The DOTFILES_OS guard makes it run once per shell.
[[ -n "$DOTFILES_OS" ]] && return

DOTFILES_OS=linux
OS=Linux
typeset -U PATH             # keep PATH deduped across every prepend

export PYENV_ROOT="$HOME/.pyenv"
# Claim the 1Password socket unless an agent socket is already inherited
# (e.g. ssh agent forwarding on headless boxes — don't clobber it)
if [[ ! ( -e "${SSH_AUTH_SOCK:-}" ) && -e "$HOME/.1password/agent.sock" ]]; then
  export SSH_AUTH_SOCK="$HOME/.1password/agent.sock"
fi
export PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:$HOME/.bun/bin:/usr/bin:$PATH"

ZSH_PLUGIN_DIRS=("/usr/share/zsh/plugins")

_mise_lazy_activate() {
  local dir="$PWD"
  while [[ "$dir" != "/" ]]; do
    if [[ -f "$dir/.mise.toml" || -f "$dir/mise.toml" ]]; then
      add-zsh-hook -D precmd _mise_lazy_activate
      add-zsh-hook -D chpwd _mise_lazy_activate
      eval "$(mise activate zsh)"
      return
    fi
    dir="${dir:h}"
  done
}
chpwd_functions+=(_mise_lazy_activate)
