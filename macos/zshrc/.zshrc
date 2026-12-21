for config in ~/.dotfiles/zsh/*.zsh; do
  source "$config"
done

export PATH="$HOME/.antigravity/antigravity/bin:$PATH"

[[ -f "$HOME/.atuin/bin/env" ]] && source "$HOME/.atuin/bin/env"

_dots_cached_init starship "$HOME/.config/starship.toml" starship init zsh
_dots_cached_init zoxide "" zoxide init zsh
_dots_cached_init atuin "" atuin init zsh
