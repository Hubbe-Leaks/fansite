-- Cadastro sem confirmação de e-mail: a insígnia de boas-vindas passa a valer só por criar a conta.
update badges
set description = 'Criar conta'
where id = 'newcomer';
